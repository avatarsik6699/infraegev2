from __future__ import annotations

from fastapi import APIRouter, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.practice.api import Session, ensure_readable_content
from app.modules.practice.readers import CheckedAnswer, check_row, task_with_checker
from app.modules.tasks.schemas import CheckRequest, CheckResponse

router = APIRouter(prefix="/tasks")


async def check(
    connection: AsyncSession,
    task_id: str,
    revision: int,
    answer: str | None,
    answers: dict[str, str] | None = None,
    *,
    request: Request | None = None,
) -> CheckedAnswer:
    row, checker = await task_with_checker(connection, task_id)
    if request is not None:
        await ensure_readable_content(row.content, request)
    return check_row(row, checker, revision, answer, answers)


# Change 191: single-answer responses keep their shape; `parts` appears only for multi-part tasks.
@router.post("/{task_id}/check", response_model=CheckResponse, response_model_exclude_none=True)
async def check_answer(
    task_id: str, body: CheckRequest, request: Request, connection: Session
) -> CheckResponse:
    result = await check(
        connection,
        task_id,
        body.solution_revision,
        body.answer,
        body.answers,
        request=request,
    )
    return CheckResponse(**result.model_dump())
