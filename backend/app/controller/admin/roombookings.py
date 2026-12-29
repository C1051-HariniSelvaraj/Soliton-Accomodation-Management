from datetime import date
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import RoomBooking, User
from app.schemas.apartment_availability import ApartmentAvailabilityRead
from app.schemas.room_booking import RoomBookingCreate, SelfBookingCreate
from app.services.roombookings import (
    ApartmentNotFoundError,
    BedUnavailableError,
    GenderMismatchError,
    GenderUnknownError,
    RoomBookingNotFoundError,
    RoomNotFoundError,
    UserProfileIncompleteError,
)
from app.services.roombookings import cancel_room_booking as cancel_room_booking_record
from app.services.roombookings import create_room_booking as create_room_booking_record
from app.services.roombookings import (
    create_self_room_booking as create_self_room_booking_record,
)
from app.services.roombookings import (
    list_apartment_availability as list_apartment_availability_records,
)
from app.services.roombookings import list_room_bookings as list_room_booking_records


def list_apartment_availability(
    db: Session,
    starts_on: date,
    ends_on: date,
) -> list[ApartmentAvailabilityRead]:
    if ends_on <= starts_on:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Check-out date must be after check-in date",
        )
    return list_apartment_availability_records(db, starts_on, ends_on)


def list_room_bookings(
    db: Session,
    apartment_id: UUID,
    starts_on: date,
    ends_on: date,
) -> list[RoomBooking]:
    if ends_on <= starts_on:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Check-out date must be after check-in date",
        )
    try:
        return list_room_booking_records(db, apartment_id, starts_on, ends_on)
    except ApartmentNotFoundError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Apartment not found",
        ) from error


def create_room_booking(
    db: Session,
    apartment_id: UUID,
    booking_data: RoomBookingCreate,
) -> RoomBooking:
    try:
        return create_room_booking_record(db, apartment_id, booking_data)
    except ApartmentNotFoundError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Apartment not found",
        ) from error
    except RoomNotFoundError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Room not found in this property",
        ) from error
    except BedUnavailableError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error),
        ) from error


def create_self_room_booking(
    db: Session,
    apartment_id: UUID,
    booking_data: SelfBookingCreate,
    user: User,
) -> RoomBooking:
    try:
        return create_self_room_booking_record(db, apartment_id, booking_data, user)
    except ApartmentNotFoundError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Apartment not found",
        ) from error
    except RoomNotFoundError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Room not found in this property",
        ) from error
    except BedUnavailableError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "BED_ALREADY_BOOKED", "message": str(error)},
        ) from error
    except GenderUnknownError as error:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "GENDER_UNKNOWN", "message": "Your profile needs a gender before you can book accommodation."},
        ) from error
    except GenderMismatchError as error:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "GENDER_MISMATCH", "message": "Your profile does not match this accommodation type."},
        ) from error
    except UserProfileIncompleteError as error:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "USER_PROFILE_INCOMPLETE", "message": "Your employee profile is incomplete. Contact an administrator."},
        ) from error


def cancel_room_booking(db: Session, apartment_id: UUID, booking_id: UUID) -> None:
    try:
        cancel_room_booking_record(db, apartment_id, booking_id)
    except (ApartmentNotFoundError, RoomBookingNotFoundError) as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Booking not found",
        ) from error
