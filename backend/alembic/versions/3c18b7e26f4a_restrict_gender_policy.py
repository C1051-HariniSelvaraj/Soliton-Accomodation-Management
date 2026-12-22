"""restrict apartment gender policies to male or female

Revision ID: 3c18b7e26f4a
Revises: 2a7f4c9d1e63
Create Date: 2026-12-22

"""
from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "3c18b7e26f4a"
down_revision: str | Sequence[str] | None = "2a7f4c9d1e63"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_constraint("ck_apartments_gender_policy", "apartments", type_="check")
    op.execute(
        "UPDATE apartments SET gender_policy = 'Male' WHERE gender_policy = 'Any'"
    )
    op.create_check_constraint(
        "ck_apartments_gender_policy",
        "apartments",
        "gender_policy IN ('Female', 'Male')",
    )
    op.alter_column(
        "apartments",
        "gender_policy",
        existing_type=sa.String(length=20),
        existing_nullable=False,
        server_default=sa.text("'Male'"),
    )


def downgrade() -> None:
    op.drop_constraint("ck_apartments_gender_policy", "apartments", type_="check")
    op.create_check_constraint(
        "ck_apartments_gender_policy",
        "apartments",
        "gender_policy IN ('Any', 'Female', 'Male')",
    )
    op.alter_column(
        "apartments",
        "gender_policy",
        existing_type=sa.String(length=20),
        existing_nullable=False,
        server_default=sa.text("'Any'"),
    )
