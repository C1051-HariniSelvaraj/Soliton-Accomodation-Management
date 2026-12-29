from datetime import date, datetime, timezone
from uuid import UUID

from sqlalchemy import and_, select,  func, text
from sqlalchemy.orm import Session


from app.models import Apartment, Flat, Room, RoomBooking, User
from app.schemas.apartment_availability import ApartmentAvailabilityRead
from app.schemas.room_booking import RoomBookingCreate, SelfBookingCreate


class ApartmentNotFoundError(LookupError):
    pass


class RoomNotFoundError(LookupError):
    pass


class BedUnavailableError(ValueError):
    pass


class GenderUnknownError(ValueError):
    pass


class GenderMismatchError(ValueError):
    pass


class UserProfileIncompleteError(ValueError):
    pass


class RoomBookingNotFoundError(LookupError):
    pass


class AlreadyHasBookingError(Exception):
    pass


def list_apartment_availability(
    db: Session,
    starts_on: date,
    ends_on: date,
) -> list[ApartmentAvailabilityRead]:
    statement = (
        select(Apartment.id, Room.id, Room.capacity, RoomBooking.bed_number)
        .select_from(Apartment)
        .outerjoin(Flat, Apartment.id == Flat.apartment_id)
        .outerjoin(Room, Flat.id == Room.flat_id)
        .outerjoin(
            RoomBooking,
            and_(
                RoomBooking.room_id == Room.id,
                RoomBooking.cancelled_at.is_(None),
                RoomBooking.starts_on < ends_on,
                RoomBooking.ends_on > starts_on,
            ),
        )
        .order_by(Apartment.created_at.desc(), Apartment.id)
    )

    capacities_by_apartment: dict[UUID, dict[UUID, int]] = {}
    booked_beds_by_apartment: dict[UUID, set[tuple[UUID, int]]] = {}
    for apartment_id, room_id, capacity, bed_number in db.execute(statement):
        capacities = capacities_by_apartment.setdefault(apartment_id, {})
        booked_beds = booked_beds_by_apartment.setdefault(apartment_id, set())
        if room_id is not None and capacity is not None:
            capacities[room_id] = capacity
        if room_id is not None and bed_number is not None:
            booked_beds.add((room_id, bed_number))

    availability = []
    for apartment_id, capacities in capacities_by_apartment.items():
        total_beds = sum(capacities.values())
        booked_beds = len(booked_beds_by_apartment[apartment_id])
        available_beds = max(total_beds - booked_beds, 0)
        availability.append(
            ApartmentAvailabilityRead(
                apartment_id=apartment_id,
                total_beds=total_beds,
                booked_beds=booked_beds,
                available_beds=available_beds,
                is_fully_booked=total_beds > 0 and available_beds == 0,
            )
        )
    return availability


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
    return _create_booking(
        db,
        apartment_id,
        room_id=booking_data.room_id,
        bed_number=booking_data.bed_number,
        starts_on=booking_data.starts_on,
        ends_on=booking_data.ends_on,
        occupant_name=booking_data.occupant_name,
        gender=booking_data.gender,
        employee_id=booking_data.employee_id,
        employee_email=str(booking_data.employee_email),
    )


def create_self_room_booking(
    db: Session,
    apartment_id: UUID,
    booking_data: SelfBookingCreate,
    user: User,
) -> RoomBooking:
    if not user.gender:
        raise GenderUnknownError
    if not user.employee_id or not user.employee_id.strip():
        raise UserProfileIncompleteError

    apartment = db.get(Apartment, apartment_id)
    if apartment is None:
        raise ApartmentNotFoundError
    if user.gender != apartment.gender_policy:
        raise GenderMismatchError

    return _create_booking(
        db,
        apartment_id,
        room_id=booking_data.room_id,
        bed_number=booking_data.bed_number,
        starts_on=booking_data.starts_on,
        ends_on=booking_data.ends_on,
        occupant_name=user.full_name,
        gender=user.gender,
        employee_id=user.employee_id,
        employee_email=user.email,
        user_id=user.id,
        booked_by=user.id,
    )

def normalize_email(email: str) -> str:
    return email.strip().lower()


def lock_person(db: Session, email: str) -> None:
    # Two requests from the same person for different rooms don't share a room
    # lock, so they would both pass the check below. This lock makes the
    # person's bookings go through one at a time. It is released on commit.
    db.execute(
        text("SELECT pg_advisory_xact_lock(hashtext(:key))"),
        {"key": f"booking-person:{email}"},
    )


def find_overlapping_booking(db: Session, email: str, starts_on, ends_on) -> RoomBooking | None:
    return db.scalar(
        select(RoomBooking)
        .where(
            func.lower(RoomBooking.employee_email) == email,
            RoomBooking.cancelled_at.is_(None),
            RoomBooking.starts_on < ends_on,   # same half-open rule as the bed check,
            RoomBooking.ends_on > starts_on,   # so back-to-back stays are allowed
        )
        .limit(1)
    )

def _create_booking(
    db: Session,
    apartment_id: UUID,
    *,
    room_id: UUID,
    bed_number: int,
    starts_on: date,
    ends_on: date,
    occupant_name: str,
    gender: str,
    employee_id: str,
    employee_email: str,
    user_id: UUID | None = None,
    booked_by: UUID | None = None,
) -> RoomBooking:
    employee_email = normalize_email(employee_email)  # NEW: stored lowercase from here on

    if db.get(Apartment, apartment_id) is None:
        raise ApartmentNotFoundError

    room_statement = (
        select(Room)
        .join(Flat, Room.flat_id == Flat.id)
        .where(Room.id == room_id, Flat.apartment_id == apartment_id)
        .with_for_update(of=Room)
    )
    room = db.scalar(room_statement)
    if room is None:
        raise RoomNotFoundError
    if bed_number > room.capacity:
        raise BedUnavailableError("The selected bed does not exist in this room.")

    # NEW: one booking per person for overlapping dates
    lock_person(db, employee_email)
    existing = find_overlapping_booking(db, employee_email, starts_on, ends_on)
    if existing is not None:
        raise AlreadyHasBookingError(
            f"A booking already exists for {employee_email} from "
            f"{existing.starts_on} to {existing.ends_on}. "
            "Choose different dates, or cancel the existing booking first."
        )

    conflict_statement = select(RoomBooking.id).where(
        RoomBooking.room_id == room.id,
        RoomBooking.bed_number == bed_number,
        RoomBooking.cancelled_at.is_(None),
        RoomBooking.starts_on < ends_on,
        RoomBooking.ends_on > starts_on,
    )
    if db.scalar(conflict_statement) is not None:
        raise BedUnavailableError("This bed is already booked for the selected dates.")

    booking = RoomBooking(
        room_id=room.id,
        bed_number=bed_number,
        occupant_name=occupant_name,
        gender=gender,
        employee_id=employee_id,
        employee_email=employee_email,
        starts_on=starts_on,
        ends_on=ends_on,
        user_id=user_id,
        booked_by=booked_by,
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


