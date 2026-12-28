from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.controller.admin.livestays import list_live_stays
from app.core.database import get_db
from app.schemas.livestays import LiveStay

router = APIRouter(prefix="/admin/stays", tags=["admin stays"])


@router.get("/live", response_model=list[LiveStay])
def live_stays(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    return list_live_stays(db, limit=limit, offset=offset)