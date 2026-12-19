from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import Apartment
from app.services.getlisting import find_apartment, list_apartments


def get_apartments(db: Session, *, limit: int, offset: int) -> list[Apartment]:
    return list_apartments(db, limit=limit, offset=offset)


def get_apartment(db: Session, apartment_id: UUID) -> Apartment:
    apartment = find_apartment(db, apartment_id)
    if apartment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Apartment not found",
        )
    return apartment
