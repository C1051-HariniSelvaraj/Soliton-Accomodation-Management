"""add users and booking ownership

Revision ID: d7b1e2c4a6f8
Revises: a91d5c7e4b20
Create Date: 2026-12-29

"""
from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "d7b1e2c4a6f8"
down_revision: str | Sequence[str] | None = "a91d5c7e4b20"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("entra_oid", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("employee_id", sa.String(length=100), nullable=True),
        sa.Column("email", sa.String(length=320), nullable=False),
        sa.Column("full_name", sa.String(length=255), nullable=False),
        sa.Column(
            "role",
            sa.String(length=20),
            server_default=sa.text("'EMPLOYEE'"),
            nullable=False,
        ),
        sa.Column("gender", sa.String(length=10), nullable=True),
        sa.Column(
            "is_active",
            sa.Boolean(),
            server_default=sa.text("true"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint("role IN ('ADMIN', 'EMPLOYEE')", name="ck_users_role"),
        sa.CheckConstraint(
            "gender IS NULL OR gender IN ('Female', 'Male')",
            name="ck_users_gender",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("email"),
        sa.UniqueConstraint("employee_id"),
        sa.UniqueConstraint("entra_oid"),
    )
    op.add_column(
        "room_bookings",
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.add_column(
        "room_bookings",
        sa.Column("booked_by", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.create_foreign_key(
        "fk_room_bookings_user_id_users",
        "room_bookings",
        "users",
        ["user_id"],
        ["id"],
    )
    op.create_foreign_key(
        "fk_room_bookings_booked_by_users",
        "room_bookings",
        "users",
        ["booked_by"],
        ["id"],
    )


def downgrade() -> None:
    op.drop_constraint(
        "fk_room_bookings_booked_by_users", "room_bookings", type_="foreignkey"
    )
    op.drop_constraint(
        "fk_room_bookings_user_id_users", "room_bookings", type_="foreignkey"
    )
    op.drop_column("room_bookings", "booked_by")
    op.drop_column("room_bookings", "user_id")
    op.drop_table("users")
