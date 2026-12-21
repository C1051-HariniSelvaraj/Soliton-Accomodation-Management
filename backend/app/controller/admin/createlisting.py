from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import Apartment
from app.schemas.apartment import ApartmentCreate
from app.services.createlisting import DuplicateApartmentNameError
from app.services.createlisting import create_apartment as create_apartment_record


def create_apartment(db: Session, apartment_data: ApartmentCreate) -> Apartment:
    try:
        return create_apartment_record(db, apartment_data)
    except DuplicateApartmentNameError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error),
        ) from error
