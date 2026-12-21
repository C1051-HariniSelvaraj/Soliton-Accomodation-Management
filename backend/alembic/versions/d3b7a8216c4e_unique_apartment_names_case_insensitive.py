"""enforce case-insensitive apartment name uniqueness

Revision ID: d3b7a8216c4e
Revises: 698e6cc2bff9
Create Date: 2026-12-21

"""
from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "d3b7a8216c4e"
down_revision: str | Sequence[str] | None = "698e6cc2bff9"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_index(
        "uq_apartments_name_ci",
        "apartments",
        [sa.text("lower(trim(name))")],
        unique=True,
    )


def downgrade() -> None:
    op.drop_index("uq_apartments_name_ci", table_name="apartments")
