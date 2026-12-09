"""Paid-order email delivery shared by billing HTTP handlers and host jobs."""

from __future__ import annotations

import asyncio
from uuid import UUID

import structlog
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.account.mail import MailUnavailable, send_account_mail
from app.modules.billing import notices
from app.modules.billing.models import AccessGrant, Payment

logger = structlog.get_logger(__name__)

# Notices sent after a request has answered; kept here so the loop does not drop them.
_mail_tasks: set[asyncio.Task[None]] = set()


async def _deliver_paid(payment_id: UUID, recipient: str, subject: str, text: str) -> None:
    try:
        await send_account_mail(recipient, subject, text)
    except MailUnavailable:
        logger.warning("billing.mail_unavailable", payment_id=str(payment_id), notice="paid")


async def mail_paid(db: AsyncSession, payment_id: UUID, *, detach: bool = False) -> None:
    """Best effort: the purchase stands even if the relay is down. In a request the SMTP
    exchange runs detached (`detach`), outside the request's database time limit, so a slow
    relay never turns a recorded payment into an error for the provider or the buyer."""
    async with db.begin():
        payment = await db.get(Payment, payment_id)
        grant = await db.scalar(select(AccessGrant).where(AccessGrant.payment_id == payment_id))
        if payment is None or grant is None or not payment.contact_email:
            return
        recipient = payment.contact_email
        subject, text = notices.paid(payment.amount_kopecks, grant.ends_at, payment.receipt_url)
    if not detach:
        await _deliver_paid(payment_id, recipient, subject, text)
        return
    task = asyncio.create_task(_deliver_paid(payment_id, recipient, subject, text))
    _mail_tasks.add(task)
    task.add_done_callback(_mail_tasks.discard)


async def drain_mail_tasks(timeout: float = 5.0) -> None:
    """Await in-flight detached paid-order notices during graceful shutdown."""
    pending = tuple(_mail_tasks)
    if not pending:
        return
    done, remaining = await asyncio.wait(pending, timeout=timeout)
    if remaining:
        logger.warning("billing.mail_shutdown_timeout", remaining=len(remaining), done=len(done))
