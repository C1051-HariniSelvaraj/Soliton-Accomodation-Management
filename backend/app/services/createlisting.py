from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Apartment, Flat, Room
from app.schemas.apartment import ApartmentCreate


class DuplicateApartmentNameError(ValueError):
    pass


def _default_room_name(index: int) -> str:
    suffix = ""
    number = index + 1
    while number:
        number, remainder = divmod(number - 1, 26)
        suffix = chr(65 + remainder) + suffix
    return f"Room {suffix}"


def _flat_type(bedroom_count: int) -> str:
    return f"{bedroom_count} BHK"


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
        room_capacities = (
            [2] * flat_data.twin_sharing_bedrooms
            + [1] * flat_data.single_sharing_bedrooms
        )
        room_names = flat_data.room_names or [
            _default_room_name(index) for index in range(len(room_capacities))
        ]
        rooms = [
            Room(room_label=room_names[index], capacity=capacity)
            for index, capacity in enumerate(room_capacities)
        ]
        apartment.flats.append(
            Flat(
                flat_number=flat_data.flat_name or f"Flat {flat_index}",
                flat_type=_flat_type(len(rooms)),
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
