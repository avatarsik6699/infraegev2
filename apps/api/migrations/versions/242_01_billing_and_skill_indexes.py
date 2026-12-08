"""Additive indexes for hot billing queries and task skill filtering (Change 242).

Purely additive: no table, column, constraint or grant changes; previous 198_01 releases
continue reading their schema unchanged.
"""

import sqlalchemy as sa
from alembic import op

revision = "242_01"
down_revision = "198_01"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_index(
        "ix_billing_payment_paid_at",
        "billing_payment",
        ["paid_at"],
        schema="practice",
        postgresql_where=sa.text("status IN ('succeeded', 'refunded')"),
    )
    op.create_index(
        "ix_billing_refund_payment_id",
        "billing_refund",
        ["payment_id"],
        schema="practice",
    )
    op.create_index(
        "ix_billing_refund_status_completed",
        "billing_refund",
        ["status", "completed_at"],
        schema="practice",
    )
    op.create_index(
        "ix_task_skills",
        "task",
        ["skills"],
        schema="practice",
        postgresql_using="gin",
    )


def downgrade() -> None:
    raise RuntimeError("Restore a backup into a separate database; no destructive downgrade")
