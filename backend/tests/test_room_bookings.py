from datetime import date, timedelta

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.api.getlisting import router as get_apartment_router
from app.api.roombookings import router as room_booking_router
from app.core.database import get_db
from app.models import Apartment, Base, Flat, Room
from app.schemas.room_booking import RoomBookingCreate
from app.services.roombookings import (
    BedUnavailableError,
    cancel_room_booking,
    create_room_booking,
    list_room_bookings,
)


def create_test_room(db: Session) -> tuple[Apartment, Room]:
    apartment = Apartment(
        name="Cedar Grove",
        city="Coimbatore",
        total_flats=1,
        amenities=[],
    )
    flat = Flat(
        apartment=apartment,
        flat_number="1",
        flat_type="Shared accommodation",
        bedrooms=1,
    )
    room = Room(flat=flat, room_label="Twin 1", capacity=2)
    db.add(apartment)
    db.commit()
    return apartment, room


def make_booking(room: Room, *, bed_number: int, starts_on: date, ends_on: date) -> RoomBookingCreate:
    return RoomBookingCreate(
        room_id=room.id,
        bed_number=bed_number,
        occupant_name="Taylor Employee",
        gender="Prefer not to say",
        employee_id="EMP-100",
        employee_email="taylor@example.com",
        starts_on=starts_on,
        ends_on=ends_on,
    )


def test_room_bookings_allow_other_beds_and_non_overlapping_dates() -> None:
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    starts_on = date.today() + timedelta(days=1)

    with Session(engine) as db:
        apartment, room = create_test_room(db)
        first_booking = create_room_booking(
            db,
            apartment.id,
            make_booking(
                room,
                bed_number=1,
                starts_on=starts_on,
                ends_on=starts_on + timedelta(days=4),
            ),
        )
        second_bed_booking = create_room_booking(
            db,
            apartment.id,
            make_booking(
                room,
                bed_number=2,
                starts_on=starts_on,
                ends_on=starts_on + timedelta(days=4),
            ),
        )
        next_booking = create_room_booking(
            db,
            apartment.id,
            make_booking(
                room,
                bed_number=1,
                starts_on=starts_on + timedelta(days=4),
                ends_on=starts_on + timedelta(days=7),
            ),
        )

        assert first_booking.bed_number == 1
        assert second_bed_booking.bed_number == 2
        assert next_booking.starts_on == starts_on + timedelta(days=4)
        assert len(
            list_room_bookings(
                db,
                apartment.id,
                starts_on + timedelta(days=1),
                starts_on + timedelta(days=3),
            )
        ) == 2

    engine.dispose()


def test_room_booking_prevents_overlap_and_cancellation_releases_bed() -> None:
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    starts_on = date.today() + timedelta(days=1)

    with Session(engine) as db:
        apartment, room = create_test_room(db)
        booking = create_room_booking(
            db,
            apartment.id,
            make_booking(
                room,
                bed_number=1,
                starts_on=starts_on,
                ends_on=starts_on + timedelta(days=4),
            ),
        )

        with pytest.raises(BedUnavailableError, match="already booked"):
            create_room_booking(
                db,
                apartment.id,
                make_booking(
                    room,
                    bed_number=1,
                    starts_on=starts_on + timedelta(days=3),
                    ends_on=starts_on + timedelta(days=7),
                ),
            )

        cancel_room_booking(db, apartment.id, booking.id)
        replacement = create_room_booking(
            db,
            apartment.id,
            make_booking(
                room,
                bed_number=1,
                starts_on=starts_on,
                ends_on=starts_on + timedelta(days=4),
            ),
        )

        assert replacement.id != booking.id
        assert booking.cancelled_at is not None
        assert len(
            list_room_bookings(
                db,
                apartment.id,
                starts_on,
                starts_on + timedelta(days=4),
            )
        ) == 1

    engine.dispose()


def test_room_booking_must_start_tomorrow_or_later() -> None:
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)

    with Session(engine) as db:
        _, room = create_test_room(db)
        tomorrow = date.today() + timedelta(days=1)

        with pytest.raises(ValidationError, match="Check-in date must be tomorrow or later"):
            make_booking(
                room,
                bed_number=1,
                starts_on=date.today(),
                ends_on=tomorrow,
            )

        booking = make_booking(
            room,
            bed_number=1,
            starts_on=tomorrow,
            ends_on=tomorrow + timedelta(days=1),
        )
        assert booking.starts_on == tomorrow

    engine.dispose()


def test_room_booking_requires_valid_employee_email() -> None:
    with pytest.raises(ValidationError):
        RoomBookingCreate(
            room_id="a10a5d8a-fb9e-4d73-a81f-43e8dbe45732",
            bed_number=1,
            occupant_name="Taylor Employee",
            gender="Female",
            employee_id="EMP-100",
            employee_email="not-an-email",
            starts_on=date.today() + timedelta(days=1),
            ends_on=date.today() + timedelta(days=2),
        )


def test_room_booking_api_creates_lists_and_cancels_bookings() -> None:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)

    with Session(engine) as db:
        apartment, room = create_test_room(db)
        apartment_id = apartment.id
        room_id = room.id

    starts_on = date.today() + timedelta(days=1)
    ends_on = starts_on + timedelta(days=4)
    app = FastAPI()

    def override_get_db():
        with Session(engine) as db:
            yield db

    app.include_router(room_booking_router)
    app.include_router(get_apartment_router)
    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        response = client.post(
            f"/apartments/{apartment_id}/bookings",
            json={
                "room_id": str(room_id),
                "bed_number": 1,
                "occupant_name": "Taylor Employee",
                "gender": "Prefer not to say",
                "employee_id": "EMP-100",
                "employee_email": "taylor@example.com",
                "starts_on": starts_on.isoformat(),
                "ends_on": ends_on.isoformat(),
            },
        )
        assert response.status_code == 201
        assert response.json()["employee_email"] == "taylor@example.com"
        booking_id = response.json()["id"]

        availability_params = {
            "starts_on": starts_on.isoformat(),
            "ends_on": ends_on.isoformat(),
        }
        partial_availability = client.get(
            "/apartments/availability",
            params=availability_params,
        )
        assert partial_availability.status_code == 200
        assert partial_availability.json()[0]["available_beds"] == 1
        assert partial_availability.json()[0]["is_fully_booked"] is False

        second_bed_booking = client.post(
            f"/apartments/{apartment_id}/bookings",
            json={
                "room_id": str(room_id),
                "bed_number": 2,
                "occupant_name": "Second Employee",
                "gender": "Other",
                "employee_id": "EMP-101",
                "employee_email": "second@example.com",
                "starts_on": starts_on.isoformat(),
                "ends_on": ends_on.isoformat(),
            },
        )
        assert second_bed_booking.status_code == 201
        fully_booked = client.get(
            "/apartments/availability",
            params=availability_params,
        )
        assert fully_booked.status_code == 200
        assert fully_booked.json()[0]["available_beds"] == 0
        assert fully_booked.json()[0]["is_fully_booked"] is True

        conflict = client.post(
            f"/apartments/{apartment_id}/bookings",
            json={
                "room_id": str(room_id),
                "bed_number": 1,
                "occupant_name": "Second Employee",
                "gender": "Other",
                "employee_id": "EMP-101",
                "employee_email": "second@example.com",
                "starts_on": (starts_on + timedelta(days=3)).isoformat(),
                "ends_on": (starts_on + timedelta(days=7)).isoformat(),
            },
        )
        assert conflict.status_code == 409

        listing = client.get(
            f"/apartments/{apartment_id}/bookings",
            params={
                "starts_on": (starts_on + timedelta(days=1)).isoformat(),
                "ends_on": (starts_on + timedelta(days=2)).isoformat(),
            },
        )
        assert listing.status_code == 200
        assert listing.json()[0]["occupant_name"] == "Taylor Employee"

        cancelled = client.delete(f"/apartments/{apartment_id}/bookings/{booking_id}")
        assert cancelled.status_code == 204
        second_cancelled = client.delete(
            f"/apartments/{apartment_id}/bookings/{second_bed_booking.json()['id']}"
        )
        assert second_cancelled.status_code == 204

        available = client.get(
            f"/apartments/{apartment_id}/bookings",
            params={
                "starts_on": (starts_on + timedelta(days=1)).isoformat(),
                "ends_on": (starts_on + timedelta(days=2)).isoformat(),
            },
        )
        assert available.status_code == 200
        assert available.json() == []

    app.dependency_overrides.clear()
    engine.dispose()
