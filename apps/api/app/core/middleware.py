"""Pure ASGI request-id context binding and structured request/error logging."""

from __future__ import annotations

import re
import time
import uuid

import structlog
from fastapi import FastAPI
from starlette.datastructures import Headers, MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

logger = structlog.get_logger(__name__)

REQUEST_ID_HEADER = "X-Request-ID"
REQUEST_ID_PATTERN = re.compile(r"^[A-Za-z0-9._-]{1,64}$")


def sanitize_request_id(raw: str | None) -> str:
    """Accept bounded safe correlation ids; replace missing or malformed headers with UUID4."""
    if raw and REQUEST_ID_PATTERN.fullmatch(raw):
        return raw
    return str(uuid.uuid4())


def _is_no_store_path(path: str) -> bool:
    return (
        path.startswith("/api/auth/")
        or path == "/api/progress"
        or path.startswith("/api/progress/")
        or (path.startswith("/api/tasks/") and path.endswith("/check-and-save"))
    )


class RequestContextMiddleware:
    """Binds a validated request id into structlog contextvars and logs request completion.

    Deliberately does not log `request.client.host` — nginx's own access log already
    records it under the operator's control; duplicating it into app logs would expand
    the personal-data surface for no operational benefit (docs/SPEC.md §8, 152-ФЗ).
    """

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        headers = Headers(scope=scope)
        request_id = sanitize_request_id(headers.get(REQUEST_ID_HEADER))
        structlog.contextvars.clear_contextvars()
        structlog.contextvars.bind_contextvars(request_id=request_id)

        path: str = scope.get("path", "")
        method: str = scope.get("method", "")
        no_store = _is_no_store_path(path)
        start = time.monotonic()
        status_code: int | None = None

        async def send_with_headers(message: Message) -> None:
            nonlocal status_code
            if message["type"] == "http.response.start":
                status_code = int(message["status"])
                response_headers = MutableHeaders(scope=message)
                if no_store:
                    response_headers["Cache-Control"] = "no-store"
                response_headers[REQUEST_ID_HEADER] = request_id
            await send(message)

        await self.app(scope, receive, send_with_headers)
        duration_ms = round((time.monotonic() - start) * 1000, 2)
        logger.info(
            "request.completed",
            method=method,
            path=path,
            status_code=status_code,
            duration_ms=duration_ms,
        )


class ErrorLoggingMiddleware:
    """Pure ASGI middleware logging unhandled exceptions and HTTP 5xx responses."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        path: str = scope.get("path", "")
        method: str = scope.get("method", "")
        status_code: int | None = None

        async def send_capture(message: Message) -> None:
            nonlocal status_code
            if message["type"] == "http.response.start":
                status_code = int(message["status"])
            await send(message)

        try:
            await self.app(scope, receive, send_capture)
        except Exception:  # noqa: BLE001 — log every unhandled request failure
            logger.exception(
                "request.unhandled_error",
                method=method,
                path=path,
                error_category="unhandled_exception",
            )
            raise

        if status_code is not None and status_code >= 500:
            logger.error(
                "request.server_error",
                method=method,
                path=path,
                status_code=status_code,
                error_category="http_5xx",
            )


def register_middleware(app: FastAPI) -> None:
    # Added in this order so RequestContextMiddleware ends up outermost (Starlette wraps
    # most-recently-added middleware last) — request-id context must be bound before
    # ErrorLoggingMiddleware runs, so every error line is correlatable.
    app.add_middleware(ErrorLoggingMiddleware)
    app.add_middleware(RequestContextMiddleware)
