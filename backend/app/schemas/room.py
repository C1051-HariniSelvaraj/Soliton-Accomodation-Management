from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class RoomCreate(BaseModel):
    flat_id: UUID
    room_label: str = Field(min_length=1, max_length=50)
    capacity: int = Field(ge=1)


class RoomUpdate(BaseModel):
    room_label: str | None = Field(default=None, min_length=1, max_length=50)
    capacity: int | None = Field(default=None, ge=1)

    @model_validator(mode="after")
    def validate_changes(self) -> "RoomUpdate":
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided")
        if any(getattr(self, field) is None for field in self.model_fields_set):
            raise ValueError("Room fields cannot be null")
        return self


class RoomRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    flat_id: UUID
    room_label: str
    capacity: int
    created_at: datetime
    updated_at: datetime
