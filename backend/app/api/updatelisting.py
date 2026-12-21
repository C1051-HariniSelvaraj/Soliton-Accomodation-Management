from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.controller.admin.updatelisting import update_apartment
from app.core.database import get_db
from app.schemas.apartment import ApartmentRead, ApartmentUpdate

router = APIRouter(prefix="/apartments", tags=["apartments"])


@router.patch(
    "/{apartment_id}",
    response_model=ApartmentRead,
    responses={
        status.HTTP_404_NOT_FOUND: {"description": "Apartment not found"},
        status.HTTP_409_CONFLICT: {"description": "Apartment update conflicts with database constraints"},
    },
)
def patch_apartment(
    apartment_id: UUID,
    apartment_data: ApartmentUpdate,
    db: Session = Depends(get_db),
) -> ApartmentRead:
    return update_apartment(db, apartment_id, apartment_data)
