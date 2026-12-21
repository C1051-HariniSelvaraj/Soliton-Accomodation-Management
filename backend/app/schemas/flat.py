from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.schemas.room import RoomRead


class FlatCreate(BaseModel):
    apartment_id: UUID
    flat_number: str = Field(min_length=1, max_length=50)
    flat_type: str = Field(min_length=1, max_length=50)
    bedrooms: int = Field(ge=1)


class FlatUpdate(BaseModel):
    flat_number: str | None = Field(default=None, min_length=1, max_length=50)
    flat_type: str | None = Field(default=None, min_length=1, max_length=50)
    bedrooms: int | None = Field(default=None, ge=1)

    @model_validator(mode="after")
    def validate_changes(self) -> "FlatUpdate":
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided")
        if any(getattr(self, field) is None for field in self.model_fields_set):
            raise ValueError("Flat fields cannot be null")
        return self


class FlatRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    apartment_id: UUID
    flat_number: str
    flat_type: str
    bedrooms: int
    created_at: datetime
    updated_at: datetime


class FlatDetailRead(FlatRead):
    rooms: list[RoomRead] = Field(default_factory=list)
