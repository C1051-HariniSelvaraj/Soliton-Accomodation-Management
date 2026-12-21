from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Apartment, Flat, Room
from app.schemas.apartment import ApartmentCreate


class DuplicateApartmentNameError(ValueError):
    pass


def create_apartment(db: Session, apartment_data: ApartmentCreate) -> Apartment:
    normalized_name = apartment_data.name.strip().lower()
    existing_apartment_id = db.scalar(
        select(Apartment.id)
        .where(func.lower(func.trim(Apartment.name)) == normalized_name)
        .limit(1)
    )
    if existing_apartment_id is not None:
        raise DuplicateApartmentNameError("An apartment with this name already exists.")

    apartment_values = apartment_data.model_dump(exclude={"flats"})
    apartment_values["google_maps_link"] = str(apartment_data.google_maps_link)
    apartment = Apartment(**apartment_values)

    for flat_index, flat_data in enumerate(apartment_data.flats or [], start=1):
        rooms = [
            Room(room_label=f"Twin {room_index}", capacity=2)
            for room_index in range(1, flat_data.twin_sharing_bedrooms + 1)
        ]
        rooms.extend(
            Room(room_label=f"Single {room_index}", capacity=1)
            for room_index in range(1, flat_data.single_sharing_bedrooms + 1)
        )
        apartment.flats.append(
            Flat(
                flat_number=str(flat_index),
                flat_type="Shared accommodation",
                bedrooms=len(rooms),
                rooms=rooms,
            )
        )

    db.add(apartment)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        constraint_name = getattr(getattr(error.orig, "diag", None), "constraint_name", None)
        if constraint_name == "uq_apartments_name_ci":
            raise DuplicateApartmentNameError(
                "An apartment with this name already exists."
            ) from error
        raise

    db.refresh(apartment)
    return apartment
