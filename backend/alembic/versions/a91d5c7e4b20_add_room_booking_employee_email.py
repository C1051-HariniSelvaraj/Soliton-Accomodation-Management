"""add employee email to room bookings

Revision ID: a91d5c7e4b20
Revises: 3c18b7e26f4a
Create Date: 2026-12-22

"""
from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "a91d5c7e4b20"
down_revision: str | Sequence[str] | None = "3c18b7e26f4a"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "room_bookings",
        sa.Column("employee_email", sa.String(length=320), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("room_bookings", "employee_email")
