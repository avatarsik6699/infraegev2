"""Who may read paid material: an active access grant, never the sign-in alone."""

from __future__ import annotations

import asyncio
import time
from dataclasses import dataclass
from datetime import UTC, datetime
from uuid import UUID

import structlog
from asyncpg import PostgresError
from fastapi import FastAPI, Request
from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import EnginePool, async_session, database_engine, request_engine
from app.modules.account import restrictions
from app.modules.account import service as account_service
from app.modules.account.deps import raw_session_token
from app.modules.account.models import AccountRestriction
from app.modules.account.security import token_hash
from app.modules.billing.models import AccessGrant

logger = structlog.get_logger(__name__)

# Change 242: short-TTL in-process cache for the Nginx `auth_request` hot path (/api/access/asset).
# Invalidated immediately on in-process logout, session revocation, grant/refund or restriction.
ASSET_CACHE_TTL_SECONDS = 15.0
ASSET_CACHE_MAX_ENTRIES = 2048
CHUNK_FLUSH_DELAY_SECONDS = 2.0

_asset_cache: dict[tuple[str, str], tuple[float, AccessState]] = {}
_pending_chunks: dict[tuple[str, UUID], int] = {}
_flush_task: asyncio.Task[None] | None = None


class AccessUnavailable(RuntimeError):
    """The account database did not answer; access is unknown, not denied."""


@dataclass(frozen=True)
class Restriction:
    kind: str
    reason: str
    until: datetime | None


@dataclass(frozen=True)
class AccessState:
    user_id: UUID | None
    until: datetime | None
    restriction: Restriction | None = None

    @property
    def granted(self) -> bool:
        return self.until is not None


def now() -> datetime:
    return datetime.now(UTC)


def invalidate_access_cache(user_id: UUID | None = None) -> None:
    """Drop cached asset entitlement decisions for one user, or all users when None."""
    if user_id is None:
        _asset_cache.clear()
        return
    for key in [k for k, (_, state) in _asset_cache.items() if state.user_id == user_id]:
        _asset_cache.pop(key, None)


def _evict_expired_cache(clock: float) -> None:
    for key in [k for k, (expires, _) in _asset_cache.items() if expires <= clock]:
        _asset_cache.pop(key, None)
    if len(_asset_cache) >= ASSET_CACHE_MAX_ENTRIES:
        oldest = sorted(_asset_cache.items(), key=lambda item: item[1][0])[
            : len(_asset_cache) - ASSET_CACHE_MAX_ENTRIES + 1
        ]
        for key, _ in oldest:
            _asset_cache.pop(key, None)


async def access_until(
    db: AsyncSession, user_id: UUID, *, check_restriction: bool = True
) -> datetime | None:
    """The end of the viewer's access, when a grant covers the current moment.
    Grants of repeat purchases follow each other, so the latest end is the end.
    A suspension or termination by the operator closes it (Change 198)."""
    moment = now()
    if check_restriction and await restrictions.closes_paid_access(db, user_id):
        return None
    covered, latest = (
        await db.execute(
            select(
                func.bool_or(AccessGrant.starts_at <= moment),
                func.max(AccessGrant.ends_at),
            ).where(
                AccessGrant.user_id == user_id,
                AccessGrant.revoked_at.is_(None),
                AccessGrant.ends_at > moment,
            )
        )
    ).one()
    return latest if covered else None


async def resolve(request: Request) -> AccessState:
    """The viewer's account and access, read with the account role."""
    token = raw_session_token(request)
    if not token:
        return AccessState(None, None)
    try:
        async with (
            asyncio.timeout(5),
            request_engine(request, settings.account_database_url, role="infraege_app") as engine,
            async_session(engine) as db,
        ):
            current = await account_service.current_session(db, token)
            if current is None:
                return AccessState(None, None)
            row = await restrictions.active(db, current.user_id)
            closed = row is not None and row.kind in restrictions.CLOSING
            until = (
                None if closed else await access_until(db, current.user_id, check_restriction=False)
            )
            return AccessState(
                current.user_id,
                until,
                restriction_of(row) if row else None,
            )
    except (OSError, TimeoutError, SQLAlchemyError, PostgresError, ValueError) as exc:
        logger.error("entitlement.database_unavailable", error_type=type(exc).__name__)
        raise AccessUnavailable("access unavailable") from exc


async def resolve_asset(request: Request) -> AccessState:
    """Resolve access for Nginx `auth_request` (/api/access/asset) with a short-TTL cache."""
    token = raw_session_token(request)
    if not token:
        return AccessState(None, None)
    cache_key = (token_hash(token), settings.account_database_url)
    clock = time.monotonic()
    cached = _asset_cache.get(cache_key)
    if cached is not None:
        expires, state = cached
        if expires > clock and (state.until is None or state.until > now()):
            return state
        _asset_cache.pop(cache_key, None)
    state = await resolve(request)
    if state.user_id is not None:
        _evict_expired_cache(clock)
        _asset_cache[cache_key] = (clock + ASSET_CACHE_TTL_SECONDS, state)
    return state


def restriction_of(row: AccountRestriction) -> Restriction:
    return Restriction(row.kind, row.reason, row.ends_at)


async def flush_paid_chunks(app: FastAPI | None = None) -> None:
    """Persist buffered `paid_chunks` increments in one short transaction per DB URL."""
    global _flush_task
    if not _pending_chunks:
        return
    snapshot = dict(_pending_chunks)
    _pending_chunks.clear()
    by_url: dict[str, list[tuple[UUID, int]]] = {}
    for (db_url, user_id), count in snapshot.items():
        if count > 0:
            by_url.setdefault(db_url, []).append((user_id, count))
    pool: EnginePool | None = getattr(app.state, "engines", None) if app is not None else None
    for db_url, entries in by_url.items():
        try:
            async with asyncio.timeout(5):
                if pool is not None:
                    engine = pool.get(db_url, role="infraege_app")
                    async with async_session(engine) as db, db.begin():
                        for user_id, count in entries:
                            await account_service.count_today(db, user_id, "paid_chunks", by=count)
                else:
                    engine = database_engine(db_url, role="infraege_app")
                    try:
                        async with async_session(engine) as db, db.begin():
                            for user_id, count in entries:
                                await account_service.count_today(
                                    db, user_id, "paid_chunks", by=count
                                )
                    finally:
                        await engine.dispose()
        except (OSError, TimeoutError, SQLAlchemyError, PostgresError, ValueError) as exc:
            logger.warning("entitlement.chunk_count_unavailable", error_type=type(exc).__name__)


async def _flush_after_delay(app: FastAPI | None) -> None:
    global _flush_task
    try:
        await asyncio.sleep(CHUNK_FLUSH_DELAY_SECONDS)
        await flush_paid_chunks(app)
    except asyncio.CancelledError:
        return
    finally:
        if _flush_task is asyncio.current_task():
            _flush_task = None


def queue_paid_chunk(request: Request, user_id: UUID) -> None:
    """Buffer one served paid chunk without blocking the Nginx `auth_request` 204 response."""
    global _flush_task
    key = (settings.account_database_url, user_id)
    _pending_chunks[key] = _pending_chunks.get(key, 0) + 1
    if _flush_task is None or _flush_task.done():
        _flush_task = asyncio.create_task(_flush_after_delay(request.app))


async def record_paid_chunk(request: Request, user_id: UUID) -> None:
    """Count one served paid chunk immediately for direct callers; never blocks on errors."""
    try:
        async with (
            asyncio.timeout(5),
            request_engine(request, settings.account_database_url, role="infraege_app") as engine,
            async_session(engine) as db,
            db.begin(),
        ):
            await account_service.count_today(db, user_id, "paid_chunks")
    except (OSError, TimeoutError, SQLAlchemyError, PostgresError, ValueError) as exc:
        logger.warning("entitlement.chunk_count_unavailable", error_type=type(exc).__name__)


class Viewer:
    """The reader of one request. Its access is read only when a paid item is
    asked for, so free pages never touch the account database."""

    def __init__(self, request: Request) -> None:
        self.request = request
        self._state: AccessState | None = None

    def cached(self) -> AccessState | None:
        return self._state

    async def state(self) -> AccessState:
        if self._state is None:
            self._state = await resolve(self.request)
        return self._state

    async def asset_state(self) -> AccessState:
        if self._state is None:
            self._state = await resolve_asset(self.request)
        return self._state

    async def may_read_paid(self) -> bool:
        if not settings.paywall_enabled:
            return True
        try:
            return (await self.state()).granted
        except AccessUnavailable:
            # Fail closed: an outage shows the paywall, never the paid text.
            return False

    async def may_read_paid_asset(self) -> bool:
        if not settings.paywall_enabled:
            return True
        try:
            return (await self.asset_state()).granted
        except AccessUnavailable:
            return False


SUBSCRIPTION_REQUIRED = "subscription_required"


async def task_is_paid(session: AsyncSession, task_id: str) -> bool:
    """Whether the paywall closes this task; unknown tasks are left to the reader."""
    if not settings.paywall_enabled:
        return False
    from app.modules.entitlement.registry import task_access
    from app.modules.practice.models import TaskRecord

    content = await session.scalar(select(TaskRecord.content).where(TaskRecord.id == task_id))
    return content is not None and task_access(content) == "paid"
