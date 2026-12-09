"""Change 245 regression tests: pure ASGI middleware, X-Request-ID, pooled health, config."""

from __future__ import annotations

import asyncio
import uuid
from contextlib import asynccontextmanager

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr, ValidationError

from app.core.config import Settings, settings
from app.core.middleware import REQUEST_ID_HEADER, sanitize_request_id
from app.main import create_app
from app.modules.billing import mail as billing_mail
from app.modules.health import api as health_api

pytestmark = pytest.mark.pure


def test_sanitize_request_id_accepts_safe_and_replaces_unsafe() -> None:
    assert sanitize_request_id("req-245_ok.1") == "req-245_ok.1"
    for bad in (None, "", "bad id with spaces", "bad\r\ninjected", "a" * 65, "id/slash"):
        sanitized = sanitize_request_id(bad)
        assert sanitized != bad
        uuid.UUID(sanitized)


def test_asgi_middleware_sanitizes_request_id_and_sets_no_store() -> None:
    with TestClient(create_app()) as client:
        valid = client.get("/health/live", headers={REQUEST_ID_HEADER: "trace-245.ok"})
        assert valid.status_code == 200
        assert valid.headers[REQUEST_ID_HEADER] == "trace-245.ok"

        injected = client.get("/health/live", headers={REQUEST_ID_HEADER: "bad value!"})
        assert injected.status_code == 200
        assert injected.headers[REQUEST_ID_HEADER] != "bad value!"
        uuid.UUID(injected.headers[REQUEST_ID_HEADER])

        # Private paths keep Cache-Control: no-store via pure ASGI send wrapper
        session_resp = client.get("/api/auth/session")
        assert session_resp.headers.get("cache-control") == "no-store"


def test_health_ready_uses_pooled_request_engine(monkeypatch) -> None:
    monkeypatch.setattr(settings, "database_url", "postgresql://user:pass@127.0.0.1:5432/db")
    used_request_engine = False

    @asynccontextmanager
    async def fake_request_engine(request, url: str, *, role: str | None = None):
        nonlocal used_request_engine
        used_request_engine = True
        assert request is not None
        assert role == "infraege_runtime"
        yield object()

    class DummySession:
        def __init__(self, _engine) -> None:
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        @asynccontextmanager
        async def begin(self):
            yield

    async def fake_require_schema(_session) -> None:
        return None

    monkeypatch.setattr(health_api, "request_engine", fake_request_engine)
    monkeypatch.setattr(health_api, "AsyncSession", DummySession)
    monkeypatch.setattr(health_api, "require_schema", fake_require_schema)

    with TestClient(create_app()) as client:
        resp = client.get("/health/ready")
        assert resp.status_code == 200
        assert used_request_engine is True


def test_production_settings_require_strong_csrf_secret() -> None:
    with pytest.raises(ValidationError, match="AUTH_CSRF_SECRET"):
        Settings(app_env="production", auth_csrf_secret=SecretStr("short"))
    ok = Settings(app_env="production", auth_csrf_secret=SecretStr("x" * 32))
    assert ok.is_production is True
    assert ok.task_files_dir == "/var/lib/infraege/task-files"


def test_drain_mail_tasks_waits_for_inflight_notice() -> None:
    finished = False

    async def scenario() -> None:
        nonlocal finished

        async def work() -> None:
            nonlocal finished
            await asyncio.sleep(0.01)
            finished = True

        task = asyncio.create_task(work())
        billing_mail._mail_tasks.add(task)
        task.add_done_callback(billing_mail._mail_tasks.discard)
        await billing_mail.drain_mail_tasks(timeout=1.0)
        assert finished is True

    asyncio.run(scenario())
