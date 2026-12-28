from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models import Flat, Room, RoomBooking


def list_live_stays(
    db: Session, *, today: date, limit: int, offset: int
) -> list[RoomBooking]:
    statement = (
        select(RoomBooking)
        .options(
            joinedload(RoomBooking.room)
            .joinedload(Room.flat)
            .joinedload(Flat.apartment)
        )
        .where(
            RoomBooking.cancelled_at.is_(None),
            RoomBooking.starts_on <= today,
            RoomBooking.ends_on > today,
        )
        .order_by(RoomBooking.starts_on, RoomBooking.id)
        .offset(offset)
        .limit(limit)
    )
    return list(db.scalars(statement).all())