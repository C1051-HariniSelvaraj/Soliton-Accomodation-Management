from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.controller.admin.createlisting import create_apartment
from app.core.database import get_db
from app.schemas.apartment import ApartmentCreate, ApartmentRead

router = APIRouter(prefix="/apartments", tags=["apartments"])


@router.post(
    "",
    response_model=ApartmentRead,
    status_code=status.HTTP_201_CREATED,
    responses={
        status.HTTP_409_CONFLICT: {
            "description": "Apartment name already exists or has invalid references",
        }
    },
)
def post_apartment(
    apartment_data: ApartmentCreate,
    db: Session = Depends(get_db),
) -> ApartmentRead:
    return create_apartment(db, apartment_data)
