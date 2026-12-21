"""normalize Coimbatore city aliases

Revision ID: a6c2d9e41870
Revises: f19c3a7d2b60
Create Date: 2026-12-21

"""
from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "a6c2d9e41870"
down_revision: str | Sequence[str] | None = "f19c3a7d2b60"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        UPDATE apartments
        SET city = 'Coimbatore'
        WHERE lower(trim(city)) IN ('cbe', 'coimbatore')
        """
    )


def downgrade() -> None:
    # Canonicalized values cannot be reliably mapped back to their original aliases.
    pass
