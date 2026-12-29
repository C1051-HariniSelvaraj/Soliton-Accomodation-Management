"""set flat type from bedroom count

Revision ID: ae02b5ca7c19
Revises: d7b1e2c4a6f8
Create Date: 2026-12-29 16:07:07.730123

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'ae02b5ca7c19'
down_revision: Union[str, Sequence[str], None] = 'd7b1e2c4a6f8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        "UPDATE flats SET flat_type = bedrooms::text || ' BHK' "
        "WHERE flat_type = 'Shared accommodation'"
    )


def downgrade() -> None:
    pass  # the old text carried no information, so there is nothing to restore
