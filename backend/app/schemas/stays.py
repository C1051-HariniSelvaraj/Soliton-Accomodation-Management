from datetime import date

from pydantic import BaseModel

class LiveStay(BaseModel):
    employee_id: str
    name: str
    email: str | None
    gender: str
    apartment_name: str
    city: str
    flat_number: str
    room_label: str
    bed_number: int
    starts_on: date
    ends_on: date