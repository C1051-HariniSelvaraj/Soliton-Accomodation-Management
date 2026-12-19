from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Apartment


def list_apartments(db: Session, *, limit: int, offset: int) -> list[Apartment]:
    statement = (
        select(Apartment)
        .order_by(Apartment.created_at.desc(), Apartment.id)
        .offset(offset)
        .limit(limit)
    )
    return list(db.scalars(statement).all())


def find_apartment(db: Session, apartment_id: UUID) -> Apartment | None:
    return db.get(Apartment, apartment_id)
