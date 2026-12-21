from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Apartment
from app.schemas.apartment import ApartmentUpdate


def update_apartment_record(
    db: Session,
    apartment_id: UUID,
    apartment_data: ApartmentUpdate,
) -> Apartment | None:
    apartment = db.get(Apartment, apartment_id)
    if apartment is None:
        return None

    for field, value in apartment_data.model_dump(exclude_unset=True).items():
        if field == "google_maps_link" and value is not None:
            value = str(value)
        setattr(apartment, field, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise

    db.refresh(apartment)
    return apartment
