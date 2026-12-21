"""add apartment amenities and room instructions

Revision ID: e4b7c1942f61
Revises: d3b7a8216c4e
Create Date: 2026-12-21

"""
from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "e4b7c1942f61"
down_revision: str | Sequence[str] | None = "d3b7a8216c4e"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "apartments",
        sa.Column("food_included", sa.Boolean(), server_default=sa.text("false"), nullable=False),
    )
    op.add_column(
        "apartments",
        sa.Column("room_service", sa.Boolean(), server_default=sa.text("false"), nullable=False),
    )
    op.add_column(
        "apartments",
        sa.Column("kitchen_available", sa.Boolean(), server_default=sa.text("false"), nullable=False),
    )
    op.add_column(
        "apartments",
        sa.Column("room_instructions", sa.Text(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("apartments", "room_instructions")
    op.drop_column("apartments", "kitchen_available")
    op.drop_column("apartments", "room_service")
    op.drop_column("apartments", "food_included")
