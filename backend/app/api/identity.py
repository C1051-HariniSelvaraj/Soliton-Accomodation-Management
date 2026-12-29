from fastapi import APIRouter, Depends

from app.core.auth import get_current_user
from app.models import User
from app.schemas.user import CurrentUserRead

router = APIRouter(tags=["identity"])


@router.get("/me", response_model=CurrentUserRead)
def get_me(user: User = Depends(get_current_user)) -> CurrentUserRead:
    return user
