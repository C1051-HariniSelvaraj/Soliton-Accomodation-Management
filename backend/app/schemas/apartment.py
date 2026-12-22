from datetime import datetime
from typing import Literal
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
    flat_name: str | None = Field(default=None, min_length=1, max_length=50)
    twin_sharing_bedrooms: int = Field(ge=0)
    single_sharing_bedrooms: int = Field(ge=0)
    room_names: list[str] | None = Field(default=None, max_length=100)

    @field_validator("flat_name")
    @classmethod
    def clean_flat_name(cls, flat_name: str | None) -> str | None:
        if flat_name is None:
            return None
        normalized = flat_name.strip()
        if not normalized:
            raise ValueError("Flat names cannot be blank")
        return normalized

    @field_validator("room_names")
    @classmethod
    def clean_room_names(cls, room_names: list[str] | None) -> list[str] | None:
        if room_names is None:
            return None

        normalized = [room_name.strip() for room_name in room_names]
        if any(not room_name for room_name in normalized):
            raise ValueError("Room names cannot be blank")
        if any(len(room_name) > 50 for room_name in normalized):
            raise ValueError("Room names cannot exceed 50 characters")
        if len({room_name.casefold() for room_name in normalized}) != len(normalized):
            raise ValueError("Room names must be unique within each flat")
        return normalized

    @model_validator(mode="after")
    def validate_bedrooms(self) -> "ApartmentFlatCreate":
        bedroom_count = self.twin_sharing_bedrooms + self.single_sharing_bedrooms
        if bedroom_count < 1:
            raise ValueError("Each flat must have at least one bedroom")
        if self.room_names is not None and len(self.room_names) != bedroom_count:
            raise ValueError("The number of room names must match the bedroom count")
        return self


class ApartmentCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    google_maps_link: AnyHttpUrl
    city: str = Field(min_length=1, max_length=100)
    total_flats: int = Field(ge=0)
    gender_policy: Literal["Any", "Female", "Male"] = "Any"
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
        flat_names = [
            (flat.flat_name or f"Flat {flat_index}").casefold()
            for flat_index, flat in enumerate(self.flats or [], start=1)
        ]
        if len(flat_names) != len(set(flat_names)):
            raise ValueError("Flat names must be unique within the property")
        return self


class ApartmentUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    google_maps_link: AnyHttpUrl | None = None
    city: str | None = Field(default=None, min_length=1, max_length=100)
    total_flats: int | None = Field(default=None, ge=0)
    gender_policy: Literal["Any", "Female", "Male"] | None = None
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
    gender_policy: Literal["Any", "Female", "Male"]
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
