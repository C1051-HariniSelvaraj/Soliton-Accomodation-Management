from datetime import datetime
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from app.schemas.livestays import LiveStay
from app.services import livestays as stay_service

def list_live_stays(db: Session, *, limit: int, offset: int) -> list[LiveStay]:
    today = datetime.now(ZoneInfo("Asia/Kolkata")).date()
    bookings = stay_service.list_live_stays(
        db, today=today, limit=limit, offset=offset
    )
    return [
        LiveStay(
            employee_id=b.employee_id,
            name=b.occupant_name,
            email=b.employee_email,
            gender=b.gender,
            apartment_name=b.room.flat.apartment.name,
            city=b.room.flat.apartment.city,
            flat_number=str(b.room.flat.flat_number),
            room_label=b.room.room_label,
            bed_number=b.bed_number,
            starts_on=b.starts_on,
            ends_on=b.ends_on,
        )
        for b in bookings
    ]