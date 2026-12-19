from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Apartment
from app.schemas.apartment import ApartmentCreate


def create_apartment(db: Session, apartment_data: ApartmentCreate) -> Apartment:
    apartment = Apartment(**apartment_data.model_dump())
    db.add(apartment)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise

    db.refresh(apartment)
    return apartment
