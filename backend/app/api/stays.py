from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.controller.admin.stays import list_stays
from app.core.database import get_db
from app.schemas.stays import LiveStay

router = APIRouter(prefix="/admin/stays", tags=["admin stays"])


@router.get("", response_model=list[LiveStay])
def stays(
    period: Literal["live", "past", "all"] = "live",
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    return list_stays(db, period=period, limit=limit, offset=offset)