from datetime import datetime, timezone
from uuid import uuid4

import pytest
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Apartment, Base
from app.schemas.apartment import (
    ApartmentCreate,
    ApartmentDetailRead,
    ApartmentRead,
    ApartmentUpdate,
)
from app.services.createlisting import DuplicateApartmentNameError, create_apartment
from app.services.getlisting import find_apartment
from app.services.updatelisting import update_apartment_record


def test_create_apartment_persists_flat_bedroom_sharing_details() -> None:
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)

    apartment_data = ApartmentCreate(
        name="Cedar Grove",
        google_maps_link="https://maps.google.com/?q=Cedar+Grove",
        city="Bengaluru",
        total_flats=1,
        amenities=["Food included", "Breakfast included", "Pet-friendly"],
        room_instructions="Keep the room tidy.\nDo not smoke indoors.",
        flats=[
            {
                "twin_sharing_bedrooms": 2,
                "single_sharing_bedrooms": 1,
            }
        ],
    )

    with Session(engine) as db:
        apartment = create_apartment(db, apartment_data)
        stored_apartment = find_apartment(db, apartment.id)

        assert stored_apartment is not None
        assert stored_apartment.total_flats == 1
        assert stored_apartment.gender_policy == "Male"
        assert stored_apartment.google_maps_link == "https://maps.google.com/?q=Cedar+Grove"
        assert stored_apartment.amenities == [
            "Food included",
            "Breakfast included",
            "Pet-friendly",
        ]
        assert stored_apartment.room_instructions == (
            "Keep the room tidy.\nDo not smoke indoors."
        )
        assert len(stored_apartment.flats) == 1
        flat = stored_apartment.flats[0]
        assert flat.bedrooms == 3
        assert sorted(room.capacity for room in flat.rooms) == [1, 2, 2]
        detail = ApartmentDetailRead.model_validate(stored_apartment)
        assert str(detail.google_maps_link) == "https://maps.google.com/?q=Cedar+Grove"
        assert detail.amenities == ["Food included", "Breakfast included", "Pet-friendly"]
        assert detail.room_instructions == "Keep the room tidy.\nDo not smoke indoors."
        assert detail.flats[0].flat_number == "Flat 1"
        assert sorted(room.room_label for room in detail.flats[0].rooms) == [
            "Room A",
            "Room B",
            "Room C",
        ]
        assert sorted(room.capacity for room in detail.flats[0].rooms) == [1, 2, 2]

    engine.dispose()


def test_create_apartment_rejects_flat_count_mismatch() -> None:
    with pytest.raises(ValidationError, match="match total_flats"):
        ApartmentCreate(
            name="Cedar Grove",
            google_maps_link="https://maps.google.com/?q=Cedar+Grove",
            city="Bengaluru",
            total_flats=2,
            flats=[
                {
                    "twin_sharing_bedrooms": 1,
                    "single_sharing_bedrooms": 0,
                }
            ],
        )


def test_create_apartment_rejects_flat_without_bedrooms() -> None:
    with pytest.raises(ValidationError, match="at least one bedroom"):
        ApartmentCreate(
            name="Cedar Grove",
            google_maps_link="https://maps.google.com/?q=Cedar+Grove",
            city="Bengaluru",
            total_flats=1,
            flats=[
                {
                    "twin_sharing_bedrooms": 0,
                    "single_sharing_bedrooms": 0,
                }
            ],
        )


def test_create_apartment_persists_custom_flat_room_names_and_gender_policy() -> None:
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)

    apartment_data = ApartmentCreate(
        name="North House",
        google_maps_link="https://maps.google.com/?q=North+House",
        city="Bengaluru",
        total_flats=1,
        gender_policy="Female",
        flats=[
            {
                "flat_name": "Garden flat",
                "twin_sharing_bedrooms": 1,
                "single_sharing_bedrooms": 1,
                "room_names": ["Twin room", "Single room"],
            }
        ],
    )

    with Session(engine) as db:
        apartment = create_apartment(db, apartment_data)
        stored_apartment = find_apartment(db, apartment.id)

        assert stored_apartment is not None
        assert stored_apartment.gender_policy == "Female"
        assert stored_apartment.flats[0].flat_number == "Garden flat"
        assert [(room.room_label, room.capacity) for room in stored_apartment.flats[0].rooms] == [
            ("Twin room", 2),
            ("Single room", 1),
        ]
        detail = ApartmentDetailRead.model_validate(stored_apartment)
        assert detail.gender_policy == "Female"

    engine.dispose()


def test_apartment_gender_policy_can_be_updated() -> None:
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)

    with Session(engine) as db:
        apartment = create_apartment(
            db,
            ApartmentCreate(
                name="Cedar Grove",
                google_maps_link="https://maps.google.com/?q=Cedar+Grove",
                city="Bengaluru",
                total_flats=0,
            ),
        )
        updated = update_apartment_record(
            db,
            apartment.id,
            ApartmentUpdate(gender_policy="Female"),
        )

        assert updated is not None
        assert updated.gender_policy == "Female"

    engine.dispose()


def test_create_apartment_rejects_duplicate_flat_or_room_names() -> None:
    with pytest.raises(ValidationError, match="Flat names must be unique"):
        ApartmentCreate(
            name="Cedar Grove",
            google_maps_link="https://maps.google.com/?q=Cedar+Grove",
            city="Bengaluru",
            total_flats=2,
            flats=[
                {
                    "flat_name": "Flat One",
                    "twin_sharing_bedrooms": 1,
                    "single_sharing_bedrooms": 0,
                },
                {
                    "flat_name": "flat one",
                    "twin_sharing_bedrooms": 1,
                    "single_sharing_bedrooms": 0,
                },
            ],
        )

    with pytest.raises(ValidationError, match="Room names must be unique"):
        ApartmentCreate(
            name="Cedar Grove",
            google_maps_link="https://maps.google.com/?q=Cedar+Grove",
            city="Bengaluru",
            total_flats=1,
            flats=[
                {
                    "twin_sharing_bedrooms": 2,
                    "single_sharing_bedrooms": 0,
                    "room_names": ["Room A", " room a "],
                }
            ],
        )


def test_create_apartment_rejects_invalid_gender_policy() -> None:
    with pytest.raises(ValidationError):
        ApartmentCreate(
            name="Cedar Grove",
            google_maps_link="https://maps.google.com/?q=Cedar+Grove",
            city="Bengaluru",
            total_flats=0,
            gender_policy="Any",
        )


def test_create_apartment_rejects_case_insensitive_duplicate_names() -> None:
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)

    with Session(engine) as db:
        create_apartment(
            db,
            ApartmentCreate(
                name="Cedar Grove",
                google_maps_link="https://maps.google.com/?q=Cedar+Grove",
                city="Bengaluru",
                total_flats=0,
                gender_policy="Male",
            ),
        )

        with pytest.raises(DuplicateApartmentNameError, match="already exists"):
            create_apartment(
                db,
                ApartmentCreate(
                    name="  cEdAr gRoVe  ",
                    google_maps_link="https://maps.google.com/?q=Other",
                    city="Mysuru",
                    total_flats=0,
                ),
            )

    engine.dispose()


def test_apartment_amenities_are_trimmed_and_deduplicated_case_insensitively() -> None:
    apartment_data = ApartmentCreate(
        name="Cedar Grove",
        google_maps_link="https://maps.google.com/?q=Cedar+Grove",
        city="Bengaluru",
        total_flats=0,
        amenities=[" Food included ", "food INCLUDED", "Breakfast included", "  "],
    )

    assert apartment_data.amenities == ["Food included", "Breakfast included"]


@pytest.mark.parametrize("city", ["cbe", "CBE", "coimbatore", "COIMBATORE", " CoImBaToRe "])
def test_coimbatore_city_aliases_are_canonicalized(city: str) -> None:
    apartment_data = ApartmentCreate(
        name="Cedar Grove",
        google_maps_link="https://maps.google.com/?q=Cedar+Grove",
        city=city,
        total_flats=0,
    )
    apartment_update = ApartmentUpdate(city=city)

    assert apartment_data.city == "Coimbatore"
    assert apartment_update.city == "Coimbatore"


@pytest.mark.parametrize("city", ["banglore", "bglr", "BANGLORE", "Banglore", " BGLR "])
def test_banglore_city_aliases_are_canonicalized(city: str) -> None:
    apartment_data = ApartmentCreate(
        name="Cedar Grove",
        google_maps_link="https://maps.google.com/?q=Cedar+Grove",
        city=city,
        total_flats=0,
    )
    apartment_update = ApartmentUpdate(city=city)

    assert apartment_data.city == "Banglore"
    assert apartment_update.city == "Banglore"


def test_apartment_creation_requires_http_google_maps_link() -> None:
    with pytest.raises(ValidationError):
        ApartmentCreate(
            name="Cedar Grove",
            google_maps_link="not a URL",
            city="Bengaluru",
            total_flats=0,
        )


@pytest.mark.parametrize(
    "url",
    [
        "https://www.google.com/maps/place/Cedar+Grove",
        "https://google.com/maps?q=Cedar+Grove",
        "https://maps.google.com/?q=Cedar+Grove",
        "https://maps.app.goo.gl/example",
        "https://goo.gl/maps/example",
    ],
)
def test_apartment_maps_link_accepts_google_maps_urls(url: str) -> None:
    apartment = ApartmentCreate(
        name="Cedar Grove",
        google_maps_link=url,
        city="Bengaluru",
        total_flats=0,
    )

    assert str(apartment.google_maps_link).startswith("https://")


@pytest.mark.parametrize(
    "url",
    [
        "http://maps.google.com/?q=Cedar+Grove",
        "https://example.com/maps",
        "https://google.com/search?q=Cedar+Grove",
        "https://goo.gl/short-link",
    ],
)
def test_apartment_maps_link_rejects_non_google_or_non_maps_urls(url: str) -> None:
    with pytest.raises(ValidationError):
        ApartmentCreate(
            name="Cedar Grove",
            google_maps_link=url,
            city="Bengaluru",
            total_flats=0,
        )


def test_apartment_update_rejects_non_google_maps_url() -> None:
    with pytest.raises(ValidationError):
        ApartmentUpdate(google_maps_link="https://example.com/maps")


def test_apartment_update_can_clear_optional_map_link_and_instructions() -> None:
    apartment_update = ApartmentUpdate(
        google_maps_link=None,
        room_instructions=None,
    )

    assert apartment_update.model_dump(exclude_unset=True) == {
        "google_maps_link": None,
        "room_instructions": None,
    }


def test_existing_apartment_address_remains_available_without_maps_link() -> None:
    apartment = ApartmentRead(
        id=uuid4(),
        name="Existing property",
        address="12 Green Street",
        google_maps_link=None,
        city="Bengaluru",
        total_flats=0,
        gender_policy="Male",
        amenities=[],
        room_instructions=None,
        created_by=None,
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc),
    )

    assert apartment.address == "12 Green Street"
    assert apartment.google_maps_link is None


def test_database_rejects_case_insensitive_duplicate_apartment_names() -> None:
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)

    with Session(engine) as db:
        db.add(
            Apartment(
                name="Cedar Grove",
                address="12 Green Street",
                city="Bengaluru",
                total_flats=0,
            )
        )
        db.commit()
        db.add(
            Apartment(
                name="CEDAR GROVE",
                address="14 Blue Street",
                city="Mysuru",
                total_flats=0,
            )
        )

        with pytest.raises(IntegrityError):
            db.commit()
        db.rollback()

    engine.dispose()
