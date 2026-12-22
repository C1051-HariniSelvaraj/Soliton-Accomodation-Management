"""add property gender policy and standardize existing flat and room names

Revision ID: 2a7f4c9d1e63
Revises: 5d8a1f2c7b43
Create Date: 2026-12-22

"""
from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "2a7f4c9d1e63"
down_revision: str | Sequence[str] | None = "5d8a1f2c7b43"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _room_name(index: int) -> str:
    suffix = ""
    number = index + 1
    while number:
        number, remainder = divmod(number - 1, 26)
        suffix = chr(65 + remainder) + suffix
    return f"Room {suffix}"


def upgrade() -> None:
    op.add_column(
        "apartments",
        sa.Column(
            "gender_policy",
            sa.String(length=20),
            server_default="Any",
            nullable=False,
        ),
    )
    op.create_check_constraint(
        "ck_apartments_gender_policy",
        "apartments",
        "gender_policy IN ('Any', 'Female', 'Male')",
    )

    op.execute(
        """
        UPDATE flats
        SET flat_number = 'Flat ' || flat_number
        WHERE flat_number ~ '^[0-9]+$'
        """
    )

    connection = op.get_bind()
    rooms = sa.table(
        "rooms",
        sa.column("id", sa.Uuid()),
        sa.column("flat_id", sa.Uuid()),
        sa.column("room_label", sa.String(length=50)),
    )
    room_rows = connection.execute(
        sa.select(rooms.c.id, rooms.c.flat_id)
        .order_by(rooms.c.flat_id, rooms.c.id)
    )
    counts: dict[object, int] = {}
    for room_id, flat_id in room_rows:
        room_index = counts.get(flat_id, 0)
        connection.execute(
            rooms.update()
            .where(rooms.c.id == room_id)
            .values(room_label=_room_name(room_index))
        )
        counts[flat_id] = room_index + 1


def downgrade() -> None:
    connection = op.get_bind()
    flats = sa.table(
        "flats",
        sa.column("id", sa.Uuid()),
        sa.column("flat_number", sa.String(length=50)),
    )
    flat_rows = connection.execute(sa.select(flats.c.id, flats.c.flat_number))
    for flat_id, flat_number in flat_rows:
        if flat_number.startswith("Flat ") and flat_number[5:].isdigit():
            connection.execute(
                flats.update()
                .where(flats.c.id == flat_id)
                .values(flat_number=flat_number[5:])
            )

    rooms = sa.table(
        "rooms",
        sa.column("id", sa.Uuid()),
        sa.column("flat_id", sa.Uuid()),
        sa.column("capacity", sa.Integer()),
        sa.column("room_label", sa.String(length=50)),
    )
    room_rows = connection.execute(
        sa.select(rooms.c.id, rooms.c.flat_id, rooms.c.capacity)
        .order_by(rooms.c.flat_id, rooms.c.capacity.desc(), rooms.c.id)
    )
    counts: dict[tuple[object, int], int] = {}
    for room_id, flat_id, capacity in room_rows:
        key = (flat_id, capacity)
        room_index = counts.get(key, 0) + 1
        prefix = "Twin" if capacity == 2 else "Single" if capacity == 1 else "Room"
        connection.execute(
            rooms.update()
            .where(rooms.c.id == room_id)
            .values(room_label=f"{prefix} {room_index}")
        )
        counts[key] = room_index

    op.drop_constraint("ck_apartments_gender_policy", "apartments", type_="check")
    op.drop_column("apartments", "gender_policy")
