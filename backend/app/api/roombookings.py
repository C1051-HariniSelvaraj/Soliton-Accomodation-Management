from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.controller.admin.roombookings import (
    cancel_room_booking,
    create_room_booking,
    create_self_room_booking,
    list_apartment_availability,
    list_room_bookings,
)
from app.core.database import get_db
from app.models import User
from app.schemas.apartment_availability import ApartmentAvailabilityRead
from app.schemas.room_booking import (
    RoomBookingCreate,
    RoomBookingRead,
    SelfBookingCreate,
)

router = APIRouter(prefix="/apartments", tags=["room bookings"])


@router.get(
    "/availability",
    response_model=list[ApartmentAvailabilityRead],
)
def get_apartment_availability(
    starts_on: date = Query(),
    ends_on: date = Query(),
    db: Session = Depends(get_db),
) -> list[ApartmentAvailabilityRead]:
    return list_apartment_availability(db, starts_on, ends_on)


@router.get(
    "/{apartment_id}/bookings",
    response_model=list[RoomBookingRead],
    responses={status.HTTP_404_NOT_FOUND: {"description": "Apartment not found"}},
)
def get_room_bookings(
    apartment_id: UUID,
    starts_on: date = Query(),
    ends_on: date = Query(),
    db: Session = Depends(get_db),
) -> list[RoomBookingRead]:
    return list_room_bookings(db, apartment_id, starts_on, ends_on)


@router.post(
    "/{apartment_id}/bookings",
    response_model=RoomBookingRead,
    status_code=status.HTTP_201_CREATED,
    responses={
        status.HTTP_404_NOT_FOUND: {"description": "Apartment or room not found"},
        status.HTTP_409_CONFLICT: {"description": "Bed is already booked for those dates"},
    },
)
def post_room_booking(
    apartment_id: UUID,
    booking_data: RoomBookingCreate,
    db: Session = Depends(get_db),
) -> RoomBookingRead:
    return create_room_booking(db, apartment_id, booking_data)


@router.post(
    "/{apartment_id}/self-bookings",
    response_model=RoomBookingRead,
    status_code=status.HTTP_201_CREATED,
    responses={
        status.HTTP_403_FORBIDDEN: {"description": "Profile or accommodation policy prevents booking"},
        status.HTTP_404_NOT_FOUND: {"description": "Apartment or room not found"},
        status.HTTP_409_CONFLICT: {"description": "Bed is already booked for those dates"},
    },
)
def post_self_booking(
    apartment_id: UUID,
    booking_data: SelfBookingCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RoomBookingRead:
    return create_self_room_booking(db, apartment_id, booking_data, user)


@router.delete(
    "/{apartment_id}/bookings/{booking_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={status.HTTP_404_NOT_FOUND: {"description": "Booking not found"}},
)
def remove_room_booking(
    apartment_id: UUID,
    booking_id: UUID,
    db: Session = Depends(get_db),
) -> Response:
    cancel_room_booking(db, apartment_id, booking_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
