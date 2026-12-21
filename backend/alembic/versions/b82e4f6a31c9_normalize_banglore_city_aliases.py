"""normalize Banglore city aliases

Revision ID: b82e4f6a31c9
Revises: a6c2d9e41870
Create Date: 2026-12-21

"""
from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "b82e4f6a31c9"
down_revision: str | Sequence[str] | None = "a6c2d9e41870"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        UPDATE apartments
        SET city = 'Banglore'
        WHERE lower(trim(city)) IN ('bglr', 'banglore')
        """
    )


def downgrade() -> None:
    # Canonicalized values cannot be reliably mapped back to their original aliases.
    pass
