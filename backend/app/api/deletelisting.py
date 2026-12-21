from uuid import UUID

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.controller.admin.deletelisting import delete_apartment
from app.core.database import get_db

router = APIRouter(prefix="/apartments", tags=["apartments"])


@router.delete(
    "/{apartment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={
        status.HTTP_404_NOT_FOUND: {"description": "Apartment not found"},
        status.HTTP_409_CONFLICT: {"description": "Apartment is referenced by other records"},
    },
)
def remove_apartment(
    apartment_id: UUID,
    db: Session = Depends(get_db),
) -> Response:
    delete_apartment(db, apartment_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
