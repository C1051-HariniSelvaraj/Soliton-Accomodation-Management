from uuid import UUID

from pydantic import BaseModel


class ApartmentAvailabilityRead(BaseModel):
    apartment_id: UUID
    total_beds: int
    booked_beds: int
    available_beds: int
    is_fully_booked: bool
