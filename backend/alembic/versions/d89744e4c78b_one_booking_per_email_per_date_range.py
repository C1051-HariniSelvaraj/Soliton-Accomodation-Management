"""one booking per email per date range

Revision ID: d89744e4c78b
Revises: ae02b5ca7c19
Create Date: 2026-12-29 17:06:22.024129

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd89744e4c78b'
down_revision: Union[str, Sequence[str], None] = 'ae02b5ca7c19'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS btree_gist")
    op.execute("""
        ALTER TABLE room_bookings
        ADD CONSTRAINT ex_room_bookings_person_no_overlap
        EXCLUDE USING gist (
            lower(employee_email) WITH =,
            daterange(starts_on, ends_on, '[)') WITH &&
        )
        WHERE (cancelled_at IS NULL AND employee_email IS NOT NULL)
    """)


def downgrade() -> None:
    op.execute("ALTER TABLE room_bookings DROP CONSTRAINT ex_room_bookings_person_no_overlap")