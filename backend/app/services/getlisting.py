from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import Apartment, Flat


def list_apartments(db: Session, *, limit: int, offset: int) -> list[Apartment]:
    statement = (
        select(Apartment)
        .order_by(Apartment.created_at.desc(), Apartment.id)
        .offset(offset)
        .limit(limit)
    )
    return list(db.scalars(statement).all())


def find_apartment(db: Session, apartment_id: UUID) -> Apartment | None:
    statement = (
        select(Apartment)
        .options(selectinload(Apartment.flats).selectinload(Flat.rooms))
        .where(Apartment.id == apartment_id)
    )
    return db.scalar(statement)
