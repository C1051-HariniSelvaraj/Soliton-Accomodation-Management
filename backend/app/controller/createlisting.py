from sqlalchemy.orm import Session

from app.models import Apartment
from app.schemas.apartment import ApartmentCreate
from app.services.createlisting import create_apartment as create_apartment_record


def create_apartment(db: Session, apartment_data: ApartmentCreate) -> Apartment:
    return create_apartment_record(db, apartment_data)
