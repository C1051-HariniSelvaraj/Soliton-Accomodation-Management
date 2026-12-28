from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models import Flat, Room, RoomBooking


def list_stays(
    db: Session, *, period: str, today: date, limit: int, offset: int
) -> list[RoomBooking]:
    conditions = [RoomBooking.cancelled_at.is_(None)]
    if period == "live":
        conditions += [RoomBooking.starts_on <= today, RoomBooking.ends_on > today]
    elif period == "past":
        conditions.append(RoomBooking.ends_on <= today)

    statement = (
        select(RoomBooking)
        .options(
            joinedload(RoomBooking.room)
            .joinedload(Room.flat)
            .joinedload(Flat.apartment)
        )
        .where(*conditions)
        .order_by(RoomBooking.starts_on.desc(), RoomBooking.id)
        .offset(offset)
        .limit(limit)
    )
    return list(db.scalars(statement).all())