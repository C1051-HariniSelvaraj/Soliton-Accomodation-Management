"""create date-based room bed bookings

Revision ID: 5d8a1f2c7b43
Revises: c91d8f4a2e73
Create Date: 2026-12-22

"""
from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "5d8a1f2c7b43"
down_revision: str | Sequence[str] | None = "c91d8f4a2e73"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "room_bookings",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("room_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("bed_number", sa.Integer(), nullable=False),
        sa.Column("occupant_name", sa.String(length=255), nullable=False),
        sa.Column("gender", sa.String(length=50), nullable=False),
        sa.Column("employee_id", sa.String(length=100), nullable=False),
        sa.Column("starts_on", sa.Date(), nullable=False),
        sa.Column("ends_on", sa.Date(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("cancelled_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "bed_number >= 1",
            name="ck_room_bookings_bed_number_positive",
        ),
        sa.CheckConstraint(
            "ends_on > starts_on",
            name="ck_room_bookings_valid_dates",
        ),
        sa.ForeignKeyConstraint(["room_id"], ["rooms.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_room_bookings_room_bed_dates",
        "room_bookings",
        ["room_id", "bed_number", "starts_on", "ends_on"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_room_bookings_room_bed_dates", table_name="room_bookings")
    op.drop_table("room_bookings")
