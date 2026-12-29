from datetime import date, datetime, timedelta
from typing import Literal
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
    model_validator,
)


class RoomBookingCreate(BaseModel):
    room_id: UUID
    bed_number: int = Field(ge=1)
    occupant_name: str = Field(min_length=1, max_length=255)
    gender: Literal["Female", "Male", "Non-binary", "Other", "Prefer not to say"]
    employee_id: str = Field(min_length=1, max_length=100)
    employee_email: EmailStr
    starts_on: date
    ends_on: date

    @field_validator("occupant_name", "employee_id")
    @classmethod
    def trim_required_text(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("This field cannot be empty")
        return normalized

    @model_validator(mode="after")
    def validate_dates(self) -> "RoomBookingCreate":
        if self.starts_on < date.today() + timedelta(days=1):
            raise ValueError("Check-in date must be tomorrow or later")
        if self.ends_on <= self.starts_on:
            raise ValueError("Check-out date must be after check-in date")
        return self


class SelfBookingCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    room_id: UUID
    bed_number: int = Field(ge=1)
    starts_on: date
    ends_on: date

    @model_validator(mode="after")
    def validate_dates(self) -> "SelfBookingCreate":
        if self.starts_on < date.today() + timedelta(days=1):
            raise ValueError("Check-in date must be tomorrow or later")
        if self.ends_on <= self.starts_on:
            raise ValueError("Check-out date must be after check-in date")
        return self


class RoomBookingRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    room_id: UUID
    bed_number: int
    occupant_name: str
    gender: str
    employee_id: str
    employee_email: EmailStr | None
    starts_on: date
    ends_on: date
    created_at: datetime
    cancelled_at: datetime | None
