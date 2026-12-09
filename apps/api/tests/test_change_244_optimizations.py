"""Change 244 regression tests: Argon2id outside DB tx, lazy paywall, facets cache, batching."""

from __future__ import annotations

import asyncio
import inspect
import re
from datetime import timedelta
from uuid import UUID, uuid4

import pytest
from fastapi import Request, Response
from fastapi.testclient import TestClient
from sqlalchemy import text, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import database_engine
from app.core.schemas import StrictModel
from app.main import create_app
from app.modules.account import api as account_api
from app.modules.account import deps as account_deps
from app.modules.account import operator_export, restrictions
from app.modules.account import schemas as account_schemas
from app.modules.account import service as account_service
from app.modules.account.models import AccountActivityDay, AccountSession
from app.modules.billing import jobs as billing_jobs
from app.modules.billing import service as billing_service
from app.modules.entitlement import service as entitlement_service
from app.modules.practice import catalog as practice_catalog
from app.modules.practice import schemas as practice_schemas
from tests.test_billing import (  # noqa: F401
    ORIGIN,
    checkout,
    first_task,
    invoice_of,
    member,
    paid_site,
    pay,
)


@pytest.mark.pure
def test_change_244_module_decoupling_invariants() -> None:
    assert account_schemas.StrictModel is StrictModel
    assert practice_schemas.StrictModel is StrictModel
    assert StrictModel.model_config.get("allow_inf_nan") is False
    assert "from app.modules.account.api" not in inspect.getsource(entitlement_service)
    assert "from app.modules.billing.api" not in inspect.getsource(billing_jobs)


@pytest.mark.db
def test_change_244_argon2_runs_outside_db_transactions(paid_site, monkeypatch) -> None:  # noqa: F811
    """Every Argon2id hash/verify call in account HTTP endpoints runs with no open DB tx."""
    active_sessions: list[AsyncSession] = []
    real_account_db = account_deps.account_db

    async def tracked_account_db(request: Request, response: Response):
        async for db in real_account_db(request, response):
            active_sessions.append(db)
            try:
                yield db
            finally:
                active_sessions.pop()

    tx_states: list[tuple[str, bool]] = []
    real_hash = account_api.hash_password
    real_verify = account_api.verify_password

    def tracked_hash(password: str) -> str:
        assert active_sessions
        tx_states.append(("hash", active_sessions[-1].in_transaction()))
        return real_hash(password)

    def tracked_verify(stored: str | None, password: str) -> bool:
        assert active_sessions
        tx_states.append(("verify", active_sessions[-1].in_transaction()))
        return real_verify(stored, password)

    app = create_app()
    app.dependency_overrides[account_deps.account_db] = tracked_account_db
    monkeypatch.setattr(account_api, "hash_password", tracked_hash)
    monkeypatch.setattr(account_api, "verify_password", tracked_verify)

    with TestClient(app) as client:
        headers = member(client, paid_site, "argon2-244@example.com")
        assert (
            client.post(
                "/api/auth/reauth",
                json={"password": "correct horse battery"},
                headers=headers,
            ).status_code
            == 204
        )
        assert (
            client.post(
                "/api/auth/password-reset/request",
                json={"email": "argon2-244@example.com"},
                headers=ORIGIN,
            ).status_code
            == 202
        )
        token = re.search(r"token=([A-Za-z0-9_-]+)", paid_site[-1][1])
        assert token is not None
        assert (
            client.post(
                "/api/auth/password-reset/confirm",
                json={"token": token.group(1), "password": "new correct horse battery"},
                headers=ORIGIN,
            ).status_code
            == 204
        )
        login = client.post(
            "/api/auth/login",
            json={"email": "argon2-244@example.com", "password": "new correct horse battery"},
            headers=ORIGIN,
        )
        assert login.status_code == 200
        headers = {**ORIGIN, "X-CSRF-Token": login.json()["csrf_token"]}
        assert (
            client.request(
                "DELETE",
                "/api/auth/account",
                json={"confirmation": "DELETE", "password": "new correct horse battery"},
                headers=headers,
            ).status_code
            == 204
        )

    assert len(tx_states) >= 5
    assert all(in_tx is False for _, in_tx in tx_states), tx_states


@pytest.mark.db
def test_change_244_free_lesson_skips_entitlement_and_session_skips_noop_commit(
    paid_site,  # noqa: F811
    database,
    monkeypatch,
) -> None:
    monkeypatch.setattr(settings, "paywall_enabled", True)
    free_entry = first_task("free", "course")
    free_material = free_entry.task.lessons[0].material_id

    entitlement_calls = 0

    async def fail_if_called(self) -> bool:
        nonlocal entitlement_calls
        entitlement_calls += 1
        return False

    monkeypatch.setattr(entitlement_service.Viewer, "may_read_paid", fail_if_called)

    commits = 0
    real_account_db = account_deps.account_db

    async def counting_account_db(request: Request, response: Response):
        nonlocal commits
        async for db in real_account_db(request, response):
            real_commit = db.commit

            async def wrapped_commit(orig=real_commit):
                nonlocal commits
                commits += 1
                await orig()

            db.commit = wrapped_commit  # type: ignore[method-assign]
            yield db

    app = create_app()
    app.dependency_overrides[account_deps.account_db] = counting_account_db

    with TestClient(app) as client:
        # 1. Free lesson never touches entitlement DB
        resp = client.get(f"/api/learning-materials/course/{free_material}/practice")
        assert resp.status_code == 200
        assert entitlement_calls == 0

        # 2. Fresh session skips commit on GET /api/auth/session
        member(client, paid_site, "session-244@example.com")
        before = commits
        s1 = client.get("/api/auth/session")
        assert s1.status_code == 200 and s1.json()["account"] is not None
        assert commits == before

        # 3. Stale session (>10 min) touches and commits once
        user_id = UUID(s1.json()["account"]["id"])

        async def age_session() -> None:
            engine = database_engine(database("app"), role="infraege_app")
            try:
                async with AsyncSession(engine) as db, db.begin():
                    await db.execute(
                        update(AccountSession)
                        .where(AccountSession.user_id == user_id)
                        .values(last_seen_at=account_service.now() - timedelta(minutes=15))
                    )
            finally:
                await engine.dispose()

        asyncio.run(age_session())
        s2 = client.get("/api/auth/session")
        assert s2.status_code == 200
        assert commits == before + 1


@pytest.mark.db
def test_change_244_facets_cache_and_batched_operator_queries(
    paid_site,  # noqa: F811
    database,
    monkeypatch,
) -> None:
    monkeypatch.setattr(settings, "billing_enabled", True)
    monkeypatch.setattr(settings, "paywall_enabled", True)
    practice_catalog.clear_facets_cache()

    with TestClient(create_app()) as client:
        # Facets cache returns identical payload on hit
        first = client.get("/api/tasks/facets")
        assert first.status_code == 200
        second = client.get("/api/tasks/facets")
        assert second.status_code == 200
        assert first.json() == second.json()

        # Two flagged accounts + partial refund for batched signals / operator_document / remainder
        h1 = member(client, paid_site, "batch-1@example.com")
        u1 = UUID(client.get("/api/auth/session").json()["account"]["id"])
        order = checkout(client, h1)
        inv, amount = invoice_of(order["redirect_url"])
        pay(client, inv, amount)

        client.cookies.clear()
        member(client, paid_site, "batch-2@example.com")
        u2 = UUID(client.get("/api/auth/session").json()["account"]["id"])

    async def verify_batched() -> None:
        engine = database_engine(database("app"), role="infraege_app")
        try:
            async with AsyncSession(engine) as db, db.begin():
                for uid in (u1, u2):
                    await account_service.ensure_day(db, uid)
                    await db.execute(
                        update(AccountActivityDay)
                        .where(AccountActivityDay.user_id == uid)
                        .values(evictions=4, cities=["Москва", "Казань", "Пермь"])
                    )
                await restrictions.restrict(db, u1, "warning", "batch test")
                payment_id = await db.scalar(
                    text("SELECT id FROM practice.billing_payment WHERE invoice_no = :inv"),
                    {"inv": inv},
                )
                assert payment_id is not None
                await db.execute(
                    text(
                        "INSERT INTO practice.billing_refund "
                        "(id, payment_id, amount_kopecks, reason, status, "
                        "idempotency_key, completed_at) "
                        "VALUES (:rid, :pid, 10000, 'partial', 'succeeded', :ikey, now())"
                    ),
                    {"rid": uuid4(), "pid": payment_id, "ikey": f"batch-244:{uuid4().hex}"},
                )
            async with AsyncSession(engine) as db:
                sigs = await restrictions.signals(db, 7)
                by_user = {row["user"]: row for row in sigs}
                assert str(u1) in by_user and str(u2) in by_user
                assert by_user[str(u1)]["restriction"] == "warning"
                assert by_user[str(u2)]["restriction"] is None

                doc = await operator_export.operator_document(db)
                emails = {item["user_id"]: item["email"] for item in doc["signals"]}
                assert emails[str(u1)] == "batch-1@example.com"
                assert emails[str(u2)] == "batch-2@example.com"
                remainders = await billing_service.remainder_receipts(db)
                assert any(
                    r["invoice"] == inv and r["remainder_kopecks"] == amount - 10000
                    for r in remainders
                )
        finally:
            await engine.dispose()

    asyncio.run(verify_batched())
