"""Anonymous HTTP boundary for the server-owned lesson practice bank."""

import asyncio
import os
import re
from collections.abc import AsyncIterator
from pathlib import Path
from typing import Annotated, Any
from urllib.parse import quote

from asyncpg import PostgresError
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import request_engine
from app.modules.entitlement.registry import task_access
from app.modules.entitlement.service import SUBSCRIPTION_REQUIRED, Viewer, task_is_paid
from app.modules.practice import catalog, readers
from app.modules.practice.files import MIME, safe_path
from app.modules.practice.schemas import PublicTask
from app.modules.practice.service import Conflict

router = APIRouter()


async def session(request: Request, response: Response) -> AsyncIterator[AsyncSession]:
    response.headers["Cache-Control"] = "no-store"
    try:
        async with (
            asyncio.timeout(5),
            request_engine(request, settings.database_url, role="infraege_runtime") as engine,
            AsyncSession(engine) as connection,
            connection.begin(),
        ):
            yield connection
    except readers.Unavailable as exc:
        raise HTTPException(404, "task or material unavailable") from exc
    except readers.InvalidAnswer as exc:
        raise HTTPException(422, "answer shape does not match the task") from exc
    except Conflict as exc:
        raise HTTPException(409, "refresh the task") from exc
    except (OSError, TimeoutError, SQLAlchemyError, PostgresError, ValueError) as exc:
        raise HTTPException(503, "practice unavailable") from exc


Session = Annotated[AsyncSession, Depends(session)]


async def ensure_readable_content(content: dict[str, Any], request: Request) -> None:
    """Change 192: a paid task needs access; 403 tells the site to show its paywall."""
    if (
        settings.paywall_enabled
        and task_access(content) == "paid"
        and not await Viewer(request).may_read_paid()
    ):
        raise HTTPException(403, SUBSCRIPTION_REQUIRED)


async def require_readable(connection: AsyncSession, request: Request, task_id: str) -> None:
    """Change 192: a paid task needs access; 403 tells the site to show its paywall."""
    if await task_is_paid(connection, task_id) and not await Viewer(request).may_read_paid():
        raise HTTPException(403, SUBSCRIPTION_REQUIRED)


@router.get("/tasks", response_model=catalog.CatalogPage)
async def get_catalog(
    query: Annotated[catalog.CatalogQuery, Query()], connection: Session
) -> catalog.CatalogPage:
    return await catalog.page(connection, query)


@router.get("/task-sitemap-index", response_model=catalog.SitemapIndex)
async def get_sitemap_index(connection: Session, response: Response) -> catalog.SitemapIndex:
    result = await catalog.sitemap_index(connection)
    response.headers["Cache-Control"] = "public, max-age=3600"
    return result


@router.get("/task-sitemap", response_model=catalog.SitemapPage)
async def get_sitemap(
    connection: Session,
    response: Response,
    page: Annotated[int, Query(ge=1, le=49999)] = 1,
) -> catalog.SitemapPage:
    result = await catalog.sitemap_page(connection, page)
    response.headers["Cache-Control"] = "public, max-age=3600"
    return result


@router.get("/tasks/suggest", response_model=catalog.SuggestPage)
async def get_suggestions(
    query: Annotated[catalog.SuggestQuery, Query()], connection: Session
) -> catalog.SuggestPage:
    return await catalog.suggest(connection, query)


@router.get("/tasks/facets", response_model=catalog.CatalogFacets)
async def get_facets(connection: Session) -> catalog.CatalogFacets:
    return await catalog.facets(connection)


@router.get("/tasks/{task_id}/next", response_model=catalog.NextTask)
async def get_next_task(
    task_id: str, query: Annotated[catalog.CatalogFilters, Query()], connection: Session
) -> catalog.NextTask:
    return await catalog.next_task(connection, task_id, query)


@router.get("/tasks/{task_id}", response_model=PublicTask)
async def get_task(task_id: str, request: Request, connection: Session) -> PublicTask:
    row = await readers.task_row(connection, task_id)
    await ensure_readable_content(row.content, request)
    return await readers.task_from_row(connection, row, paid_solution())


def paid_solution() -> readers.Deferred:
    """Change 198 (SPEC §4): with the paywall on, a paid task's solution comes on request."""
    if not settings.paywall_enabled:
        return None
    return lambda content: task_access(content) == "paid"


@router.get(
    "/learning-materials/{kind}/{material_id}/practice", response_model=readers.LessonPractice
)
async def get_lesson(
    kind: str, material_id: str, request: Request, connection: Session
) -> readers.LessonPractice:
    rows = await readers.lesson_rows(connection, kind, material_id)
    has_paid = settings.paywall_enabled and any(task_access(row.content) == "paid" for row in rows)
    if has_paid and not await Viewer(request).may_read_paid():
        return await readers.lesson_from_rows(
            connection,
            kind,
            material_id,
            rows,
            closed=lambda content: task_access(content) == "paid",
        )
    return await readers.lesson_from_rows(
        connection,
        kind,
        material_id,
        rows,
        deferred=paid_solution() if has_paid else None,
    )


@router.get("/topics/practice-summary", response_model=readers.TopicSummary)
async def get_topics(connection: Session) -> readers.TopicSummary:
    return await readers.topics(connection)


@router.get("/courses/{course_id}/practice-summary", response_model=readers.CourseSummary)
async def get_course(course_id: str, connection: Session) -> readers.CourseSummary:
    return await readers.course(connection, course_id)


@router.get("/tasks/{task_id}/files/{usage_id}", response_class=Response)
async def get_file(task_id: str, usage_id: str, request: Request, connection: Session) -> Response:
    row = await readers.task_row(connection, task_id)
    await ensure_readable_content(row.content, request)
    usage, object_file = await readers.file(connection, task_id, usage_id, row=row)
    if (
        not re.fullmatch(r"[a-f0-9]{64}", object_file.storage_key)
        or object_file.storage_key != object_file.checksum
    ):
        raise ValueError("file unavailable")
    storage = Path(os.environ.get("TASK_FILES_DIR") or settings.task_files_dir)
    path = safe_path(storage, object_file.storage_key)
    if (
        path.stat().st_size != object_file.size_bytes
        or MIME.get(object_file.format) != object_file.mime_type
    ):
        raise ValueError("file unavailable")
    disposition = "inline" if usage.purpose == "image" else "attachment"
    headers = {
        "X-Accel-Redirect": f"/_task-files/{object_file.storage_key}",
        "Content-Type": object_file.mime_type,
        "Content-Disposition": (
            f"{disposition}; filename*=UTF-8''{quote(usage.filename, safe='')}"
        ),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
    }
    if usage.purpose != "image":
        headers["X-Robots-Tag"] = "noindex"
    return Response(headers=headers)
