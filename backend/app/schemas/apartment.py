from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.schemas.flat import FlatDetailRead


class ApartmentFlatCreate(BaseModel):
    twin_sharing_bedrooms: int = Field(ge=0)
    single_sharing_bedrooms: int = Field(ge=0)

    @model_validator(mode="after")
    def validate_bedrooms(self) -> "ApartmentFlatCreate":
        if self.twin_sharing_bedrooms + self.single_sharing_bedrooms < 1:
            raise ValueError("Each flat must have at least one bedroom")
        return self


class ApartmentCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    address: str = Field(min_length=1, max_length=500)
    city: str = Field(min_length=1, max_length=100)
    total_flats: int = Field(ge=0)
    created_by: UUID | None = None
    flats: list[ApartmentFlatCreate] | None = None

    @model_validator(mode="after")
    def validate_flats(self) -> "ApartmentCreate":
        if self.flats is not None and len(self.flats) != self.total_flats:
            raise ValueError("The number of flat details must match total_flats")
        return self


class ApartmentUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    address: str | None = Field(default=None, min_length=1, max_length=500)
    city: str | None = Field(default=None, min_length=1, max_length=100)
    total_flats: int | None = Field(default=None, ge=0)

    @model_validator(mode="after")
    def validate_changes(self) -> "ApartmentUpdate":
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided")
        if any(getattr(self, field) is None for field in self.model_fields_set):
            raise ValueError("Apartment fields cannot be null")
        return self


class ApartmentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    address: str
    city: str
    total_flats: int
    created_by: UUID | None
    created_at: datetime
    updated_at: datetime


class ApartmentDetailRead(ApartmentRead):
    flats: list[FlatDetailRead] = Field(default_factory=list)
