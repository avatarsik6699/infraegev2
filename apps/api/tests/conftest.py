"""Shared session-scoped PostgreSQL 18 fixture and marker enforcement for API tests."""

from __future__ import annotations

import asyncio
import os
import subprocess
import time
from collections.abc import Callable, Iterator
from pathlib import Path

import pytest
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import database_engine
from app.modules.entitlement.service import invalidate_access_cache
from app.modules.practice.catalog import clear_facets_cache
from app.modules.practice.schemas import Bank
from app.modules.practice.service import import_bank

ROOT = Path(__file__).resolve().parents[3]
BANK = ROOT / "content/practice-bank"
IMAGE = (
    "postgres:18.6-alpine3.24@sha256:"
    "d3e1620b530c944afa6e887d22eb899824da68e19c52024bf98f5220c88a65b2"
)

MUTABLE_TABLES = (
    "practice.account_user",
    "practice.account_identity",
    "practice.account_password",
    "practice.account_session",
    "practice.account_device",
    "practice.account_activity_day",
    "practice.account_restriction",
    "practice.account_token",
    "practice.account_provider_challenge",
    "practice.progress_result",
    "practice.billing_offer_acceptance",
    "practice.billing_payment",
    "practice.access_grant",
    "practice.billing_refund",
    "practice.billing_provider_event",
)

DB_FIXTURES = frozenset({"database", "paid_site", "site"})


def pytest_collection_modifyitems(items: list[pytest.Item]) -> None:
    """Ensure every test requesting a DB fixture carries `db` so `-m pure` never boots Docker."""
    for item in items:
        fixturenames = getattr(item, "fixturenames", ())
        if DB_FIXTURES.intersection(fixturenames) and item.get_closest_marker("db") is None:
            item.add_marker(pytest.mark.db)


@pytest.fixture(scope="session")
def _pg18_database() -> Iterator[Callable[[str], str]]:
    name = f"infraege-db-test-122-{os.getpid()}"
    env = {
        "POSTGRES_USER": "infraege",
        "POSTGRES_DB": "infraege",
        "POSTGRES_PASSWORD": "infraege-122-bootstrap",
        "DB_RUNTIME_PASSWORD": "infraege-122-runtime",
        "DB_APP_PASSWORD": "infraege-122-app",
        "DB_IMPORT_PASSWORD": "infraege-122-import",
        "DB_MIGRATION_PASSWORD": "infraege-122-migration",
        "DB_BACKUP_PASSWORD": "infraege-122-backup",
    }
    command = [
        "docker",
        "run",
        "-d",
        "--name",
        name,
        "--label",
        "com.infraege.db-purpose=test",
        "-p",
        "127.0.0.1::5432",
        "-v",
        f"{ROOT}/scripts/db-provision-roles.sh:/docker-entrypoint-initdb.d/roles.sh:ro",
    ]
    for key, value in env.items():
        command.extend(["-e", f"{key}={value}"])
    subprocess.run([*command, IMAGE], check=True, capture_output=True)
    try:
        for _ in range(60):
            ready = subprocess.run(
                [
                    "docker",
                    "exec",
                    name,
                    "psql",
                    "-U",
                    "infraege_migration",
                    "-d",
                    "infraege",
                    "-tAc",
                    "SELECT 1",
                ],
                capture_output=True,
            )
            if ready.returncode == 0 and ready.stdout.strip() == b"1":
                break
            time.sleep(1)
        else:
            raise RuntimeError("test migration role did not become ready")
        port = (
            subprocess.check_output(["docker", "port", name, "5432"], text=True)
            .strip()
            .split(":")[-1]
        )

        def url(role: str) -> str:
            return f"postgresql://infraege_{role}:infraege-122-{role}@127.0.0.1:{port}/infraege"

        migration = subprocess.run(
            ["uv", "run", "alembic", "upgrade", "head"],
            cwd=ROOT / "apps/api",
            env={**os.environ, "MIGRATION_DATABASE_URL": url("migration")},
            check=False,
            capture_output=True,
            text=True,
        )
        assert migration.returncode == 0, migration.stderr[-2000:]

        async def seed() -> None:
            engine = database_engine(url("import"))
            try:
                async with AsyncSession(engine) as session, session.begin():
                    await import_bank(
                        session,
                        Bank.model_validate_json((BANK / "bank.json").read_bytes()),
                        BANK / "files",
                    )
            finally:
                await engine.dispose()

        asyncio.run(seed())
        subprocess.run(
            ["uv", "run", "alembic", "check"],
            cwd=ROOT / "apps/api",
            env={**os.environ, "MIGRATION_DATABASE_URL": url("migration")},
            check=True,
            capture_output=True,
        )
        yield url
    finally:
        subprocess.run(["docker", "rm", "-fv", name], check=True, capture_output=True)


async def _reset_mutable_tables(migration_url: str) -> None:
    engine = database_engine(migration_url)
    try:
        async with engine.begin() as conn:
            await conn.execute(text(f"TRUNCATE TABLE {', '.join(MUTABLE_TABLES)} CASCADE"))
    finally:
        await engine.dispose()


@pytest.fixture(scope="module")
def database(_pg18_database: Callable[[str], str]) -> Iterator[Callable[[str], str]]:
    """Module-isolated view over the session PG18 container: truncates mutable account/billing
    tables in milliseconds while keeping the canonical seeded practice bank intact."""
    asyncio.run(_reset_mutable_tables(_pg18_database("migration")))
    invalidate_access_cache()
    clear_facets_cache()
    yield _pg18_database
    invalidate_access_cache()
    clear_facets_cache()
