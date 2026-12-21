import pytest
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Apartment, Base
from app.schemas.apartment import ApartmentCreate, ApartmentDetailRead
from app.services.createlisting import DuplicateApartmentNameError, create_apartment
from app.services.getlisting import find_apartment


def test_create_apartment_persists_flat_bedroom_sharing_details() -> None:
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)

    apartment_data = ApartmentCreate(
        name="Cedar Grove",
        address="12 Green Street",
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
        assert detail.amenities == ["Food included", "Breakfast included", "Pet-friendly"]
        assert detail.room_instructions == "Keep the room tidy.\nDo not smoke indoors."
        assert detail.flats[0].flat_number == "1"
        assert sorted(room.capacity for room in detail.flats[0].rooms) == [1, 2, 2]

    engine.dispose()


def test_create_apartment_rejects_flat_count_mismatch() -> None:
    with pytest.raises(ValidationError, match="match total_flats"):
        ApartmentCreate(
            name="Cedar Grove",
            address="12 Green Street",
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
            address="12 Green Street",
            city="Bengaluru",
            total_flats=1,
            flats=[
                {
                    "twin_sharing_bedrooms": 0,
                    "single_sharing_bedrooms": 0,
                }
            ],
        )


def test_create_apartment_rejects_case_insensitive_duplicate_names() -> None:
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)

    with Session(engine) as db:
        create_apartment(
            db,
            ApartmentCreate(
                name="Cedar Grove",
                address="12 Green Street",
                city="Bengaluru",
                total_flats=0,
            ),
        )

        with pytest.raises(DuplicateApartmentNameError, match="already exists"):
            create_apartment(
                db,
                ApartmentCreate(
                    name="  cEdAr gRoVe  ",
                    address="14 Blue Street",
                    city="Mysuru",
                    total_flats=0,
                ),
            )

    engine.dispose()


def test_apartment_amenities_are_trimmed_and_deduplicated_case_insensitively() -> None:
    apartment_data = ApartmentCreate(
        name="Cedar Grove",
        address="12 Green Street",
        city="Bengaluru",
        total_flats=0,
        amenities=[" Food included ", "food INCLUDED", "Breakfast included", "  "],
    )

    assert apartment_data.amenities == ["Food included", "Breakfast included"]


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
