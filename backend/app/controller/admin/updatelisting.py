from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Apartment
from app.schemas.apartment import ApartmentUpdate
from app.services.updatelisting import update_apartment_record


def update_apartment(
    db: Session,
    apartment_id: UUID,
    apartment_data: ApartmentUpdate,
) -> Apartment:
    try:
        apartment = update_apartment_record(db, apartment_id, apartment_data)
    except IntegrityError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Apartment update conflicts with database constraints.",
        ) from error

    if apartment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Apartment not found",
        )
    return apartment
