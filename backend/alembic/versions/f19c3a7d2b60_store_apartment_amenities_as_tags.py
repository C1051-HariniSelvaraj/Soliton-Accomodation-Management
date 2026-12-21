"""store apartment amenities as selectable tags

Revision ID: f19c3a7d2b60
Revises: e4b7c1942f61
Create Date: 2026-12-21

"""
from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "f19c3a7d2b60"
down_revision: str | Sequence[str] | None = "e4b7c1942f61"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "apartments",
        sa.Column("amenities", sa.JSON(), server_default=sa.text("'[]'"), nullable=False),
    )
    op.execute(
        """
        UPDATE apartments
        SET amenities = (
            '[' || concat_ws(
                ',',
                CASE WHEN food_included THEN '"Food included"' END,
                CASE WHEN room_service THEN '"Room service"' END,
                CASE WHEN kitchen_available THEN '"Kitchen available"' END
            ) || ']'
        )::json
        """
    )
    op.drop_column("apartments", "food_included")
    op.drop_column("apartments", "room_service")
    op.drop_column("apartments", "kitchen_available")


def downgrade() -> None:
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
    op.execute(
        """
        UPDATE apartments
        SET food_included = amenities::jsonb ? 'Food included',
            room_service = amenities::jsonb ? 'Room service',
            kitchen_available = amenities::jsonb ? 'Kitchen available'
        """
    )
    op.drop_column("apartments", "amenities")
