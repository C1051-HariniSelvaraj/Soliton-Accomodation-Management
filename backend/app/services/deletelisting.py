from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Apartment


def delete_apartment_record(db: Session, apartment_id: UUID) -> bool:
    apartment = db.get(Apartment, apartment_id)
    if apartment is None:
        return False

    db.delete(apartment)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise
    return True
