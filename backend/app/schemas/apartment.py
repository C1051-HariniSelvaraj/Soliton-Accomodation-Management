from datetime import datetime
from uuid import UUID

from pydantic import (
    AnyHttpUrl,
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)

from app.schemas.flat import FlatDetailRead

ALLOWED_MAP_HOSTS = {
    "www.google.com",
    "google.com",
    "maps.google.com",
    "maps.app.goo.gl",
    "goo.gl",
}


def _normalize_amenities(amenities: list[str]) -> list[str]:
    normalized = []
    seen = set()

    for amenity in amenities:
        value = amenity.strip()
        key = value.casefold()
        if not value:
            continue
        if len(value) > 100:
            raise ValueError("Amenity names cannot exceed 100 characters")
        if key not in seen:
            normalized.append(value)
            seen.add(key)

    return normalized


def _normalize_city(city: str | None) -> str | None:
    if city is None:
        return None

    normalized = city.strip()
    if normalized.casefold() in {"cbe", "coimbatore"}:
        return "Coimbatore"
    if normalized.casefold() in {"bglr", "banglore"}:
        return "Banglore"
    return normalized


def _validate_google_maps_url(url: AnyHttpUrl) -> AnyHttpUrl:
    if url.scheme != "https":
        raise ValueError("Maps link must use https")

    host = (url.host or "").lower()
    path = url.path or ""
    if host not in ALLOWED_MAP_HOSTS:
        raise ValueError("Link must be a Google Maps URL")
    if host in {"www.google.com", "google.com", "goo.gl"} and not path.startswith("/maps"):
        raise ValueError("Link must be a Google Maps URL")

    return url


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
    google_maps_link: AnyHttpUrl
    city: str = Field(min_length=1, max_length=100)
    total_flats: int = Field(ge=0)
    amenities: list[str] = Field(default_factory=list, max_length=50)
    room_instructions: str | None = Field(default=None, max_length=5000)
    created_by: UUID | None = None
    flats: list[ApartmentFlatCreate] | None = None

    @field_validator("city")
    @classmethod
    def canonicalize_city(cls, city: str) -> str:
        return _normalize_city(city) or ""

    @field_validator("google_maps_link")
    @classmethod
    def require_google_maps_link(cls, url: AnyHttpUrl) -> AnyHttpUrl:
        return _validate_google_maps_url(url)

    @field_validator("amenities")
    @classmethod
    def clean_amenities(cls, amenities: list[str]) -> list[str]:
        return _normalize_amenities(amenities)

    @model_validator(mode="after")
    def validate_flats(self) -> "ApartmentCreate":
        if self.flats is not None and len(self.flats) != self.total_flats:
            raise ValueError("The number of flat details must match total_flats")
        return self


class ApartmentUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    google_maps_link: AnyHttpUrl | None = None
    city: str | None = Field(default=None, min_length=1, max_length=100)
    total_flats: int | None = Field(default=None, ge=0)
    amenities: list[str] | None = Field(default=None, max_length=50)
    room_instructions: str | None = Field(default=None, max_length=5000)

    @field_validator("google_maps_link")
    @classmethod
    def require_google_maps_link(cls, url: AnyHttpUrl | None) -> AnyHttpUrl | None:
        return None if url is None else _validate_google_maps_url(url)

    @field_validator("city")
    @classmethod
    def canonicalize_city(cls, city: str | None) -> str | None:
        return _normalize_city(city)

    @field_validator("amenities")
    @classmethod
    def clean_amenities(cls, amenities: list[str] | None) -> list[str] | None:
        return None if amenities is None else _normalize_amenities(amenities)

    @model_validator(mode="after")
    def validate_changes(self) -> "ApartmentUpdate":
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided")
        nullable_fields = {"google_maps_link", "room_instructions"}
        if any(
            getattr(self, field) is None and field not in nullable_fields
            for field in self.model_fields_set
        ):
            raise ValueError("Apartment fields cannot be null")
        return self


class ApartmentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    address: str | None
    google_maps_link: AnyHttpUrl | None
    city: str
    total_flats: int
    amenities: list[str]
    room_instructions: str | None
    created_by: UUID | None
    created_at: datetime
    updated_at: datetime

    @field_validator("city")
    @classmethod
    def canonicalize_city(cls, city: str) -> str:
        return _normalize_city(city) or ""


class ApartmentDetailRead(ApartmentRead):
    flats: list[FlatDetailRead] = Field(default_factory=list)
