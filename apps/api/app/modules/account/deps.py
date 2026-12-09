"""Shared account session, cookie, CSRF, origin and DB dependencies."""

from __future__ import annotations

from collections.abc import AsyncIterator
from typing import Annotated

import structlog
from asyncpg import PostgresError
from fastapi import Depends, HTTPException, Request, Response
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import async_session, request_engine
from app.modules.account import service
from app.modules.account.models import AccountSession
from app.modules.account.security import csrf_matches

logger = structlog.get_logger(__name__)


def cookie_name() -> str:
    return "__Host-kodumka_session" if settings.is_production else "kodumka_session"


def raw_session_token(request: Request) -> str | None:
    return request.cookies.get(cookie_name())


def require_origin(request: Request) -> None:
    origin = request.headers.get("origin")
    if origin != settings.public_origin:
        raise HTTPException(403, "origin not allowed")


def require_csrf(request: Request, submitted: str | None) -> None:
    raw = raw_session_token(request)
    secret = settings.auth_csrf_secret.get_secret_value()
    if not raw or not submitted or not csrf_matches(raw, secret, submitted):
        raise HTTPException(403, "invalid CSRF token")


async def account_db(request: Request, response: Response) -> AsyncIterator[AsyncSession]:
    response.headers["Cache-Control"] = "no-store"
    try:
        # Change 242: DB connection/lock/statement limits live on the engine (`pool_timeout=5`,
        # `connect timeout=2`, `lock_timeout=2s`, `statement_timeout=30s`), not around the full
        # HTTP handler lifetime, so 10s Robokassa or 5s SMTP calls outside DB transactions are not
        # cancelled into HTTP 503.
        async with (
            request_engine(request, settings.account_database_url, role="infraege_app") as engine,
            async_session(engine) as db,
        ):
            yield db
    except (OSError, TimeoutError, SQLAlchemyError, PostgresError, ValueError) as exc:
        origin = getattr(exc, "orig", exc)
        logger.error(
            "account.database_unavailable",
            error_type=type(exc).__name__,
            sqlstate=getattr(origin, "sqlstate", None),
        )
        raise HTTPException(503, "account service unavailable") from exc


AccountDb = Annotated[AsyncSession, Depends(account_db)]


async def active_session(request: Request, db: AsyncSession) -> AccountSession:
    current = await service.current_session(db, raw_session_token(request))
    if current is None:
        raise HTTPException(401, "sign in required")
    return current
