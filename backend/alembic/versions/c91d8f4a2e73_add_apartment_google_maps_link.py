"""add apartment Google Maps link

Revision ID: c91d8f4a2e73
Revises: b82e4f6a31c9
Create Date: 2026-12-21

"""
from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "c91d8f4a2e73"
down_revision: str | Sequence[str] | None = "b82e4f6a31c9"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.alter_column("apartments", "address", nullable=True)
    op.add_column(
        "apartments",
        sa.Column("google_maps_link", sa.String(length=2048), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("apartments", "google_maps_link")
    op.execute("UPDATE apartments SET address = '' WHERE address IS NULL")
    op.alter_column("apartments", "address", nullable=False)
