from datetime import date, datetime, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Apartment, Flat, Room, RoomBooking
from app.schemas.room_booking import RoomBookingCreate


class ApartmentNotFoundError(LookupError):
    pass


class RoomNotFoundError(LookupError):
    pass


class BedUnavailableError(ValueError):
    pass


class RoomBookingNotFoundError(LookupError):
    pass


def list_room_bookings(
    db: Session,
    apartment_id: UUID,
    starts_on: date,
    ends_on: date,
) -> list[RoomBooking]:
    if db.get(Apartment, apartment_id) is None:
        raise ApartmentNotFoundError

    statement = (
        select(RoomBooking)
        .join(Room, RoomBooking.room_id == Room.id)
        .join(Flat, Room.flat_id == Flat.id)
        .where(
            Flat.apartment_id == apartment_id,
            RoomBooking.cancelled_at.is_(None),
            RoomBooking.starts_on < ends_on,
            RoomBooking.ends_on > starts_on,
        )
        .order_by(RoomBooking.starts_on, RoomBooking.room_id, RoomBooking.bed_number)
    )
    return list(db.scalars(statement).all())


def create_room_booking(
    db: Session,
    apartment_id: UUID,
    booking_data: RoomBookingCreate,
) -> RoomBooking:
    if db.get(Apartment, apartment_id) is None:
        raise ApartmentNotFoundError

    room_statement = (
        select(Room)
        .join(Flat, Room.flat_id == Flat.id)
        .where(Room.id == booking_data.room_id, Flat.apartment_id == apartment_id)
        .with_for_update(of=Room)
    )
    room = db.scalar(room_statement)
    if room is None:
        raise RoomNotFoundError
    if booking_data.bed_number > room.capacity:
        raise BedUnavailableError("The selected bed does not exist in this room.")

    conflict_statement = select(RoomBooking.id).where(
        RoomBooking.room_id == room.id,
        RoomBooking.bed_number == booking_data.bed_number,
        RoomBooking.cancelled_at.is_(None),
        RoomBooking.starts_on < booking_data.ends_on,
        RoomBooking.ends_on > booking_data.starts_on,
    )
    if db.scalar(conflict_statement) is not None:
        raise BedUnavailableError("This bed is already booked for the selected dates.")

    booking = RoomBooking(
        room_id=room.id,
        bed_number=booking_data.bed_number,
        occupant_name=booking_data.occupant_name,
        gender=booking_data.gender,
        employee_id=booking_data.employee_id,
        starts_on=booking_data.starts_on,
        ends_on=booking_data.ends_on,
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking


def cancel_room_booking(
    db: Session,
    apartment_id: UUID,
    booking_id: UUID,
) -> bool:
    statement = (
        select(RoomBooking)
        .join(Room, RoomBooking.room_id == Room.id)
        .join(Flat, Room.flat_id == Flat.id)
        .where(RoomBooking.id == booking_id, Flat.apartment_id == apartment_id)
        .with_for_update(of=RoomBooking)
    )
    booking = db.scalar(statement)
    if booking is None:
        if db.get(Apartment, apartment_id) is None:
            raise ApartmentNotFoundError
        raise RoomBookingNotFoundError

    if booking.cancelled_at is None:
        booking.cancelled_at = datetime.now(timezone.utc)
        db.commit()
    return True
