from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.services.deletelisting import delete_apartment_record


def delete_apartment(db: Session, apartment_id: UUID) -> None:
    try:
        deleted = delete_apartment_record(db, apartment_id)
    except IntegrityError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Apartment is referenced by other records.",
        ) from error

    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Apartment not found",
        )
