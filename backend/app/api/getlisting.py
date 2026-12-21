from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.controller.admin.getlisting import get_apartment, get_apartments
from app.core.database import get_db
from app.schemas.apartment import ApartmentDetailRead, ApartmentRead

router = APIRouter(prefix="/apartments", tags=["apartments"])


@router.get("", response_model=list[ApartmentRead])
def list_apartments(
    db: Session = Depends(get_db),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> list[ApartmentRead]:
    return get_apartments(db, limit=limit, offset=offset)


@router.get("/{apartment_id}", response_model=ApartmentDetailRead)
def read_apartment(
    apartment_id: UUID,
    db: Session = Depends(get_db),
) -> ApartmentDetailRead:
    return get_apartment(db, apartment_id)
