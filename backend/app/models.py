from typing import Literal
from uuid import UUID, uuid4

from pydantic import BaseModel, Field, computed_field, model_validator


class Room(BaseModel):
    room_id: UUID = Field(default_factory=uuid4)
    room_no: str
    sharing_capacity: Literal[1, 2]
    booked_people: int = Field(default=0, ge=0)

    @model_validator(mode="after")
    def validate_booked_capacity(self) -> "Room":
        if self.booked_people > self.sharing_capacity:
            raise ValueError("Booked people cannot exceed room sharing capacity")
        return self


class Flat(BaseModel):
    flat_id: UUID = Field(default_factory=uuid4)
    flat_no: str
    rooms: list[Room] = Field(default_factory=list)

    @computed_field
    @property
    def number_of_rooms(self) -> int:
        return len(self.rooms)

    @computed_field
    @property
    def number_of_one_sharing_rooms(self) -> int:
        return sum(room.sharing_capacity == 1 for room in self.rooms)

    @computed_field
    @property
    def number_of_two_sharing_rooms(self) -> int:
        return sum(room.sharing_capacity == 2 for room in self.rooms)

    @computed_field
    @property
    def people_capacity(self) -> int:
        return sum(room.sharing_capacity for room in self.rooms)

    @computed_field
    @property
    def booked_people(self) -> int:
        return sum(room.booked_people for room in self.rooms)


class Property(BaseModel):
    property_id: UUID = Field(default_factory=uuid4)
    name: str
    address: str
    location: str
    property_type: str
    flats: list[Flat] = Field(default_factory=list)

    @computed_field
    @property
    def number_of_flats(self) -> int:
        return len(self.flats)

    @computed_field
    @property
    def number_of_rooms(self) -> int:
        return sum(flat.number_of_rooms for flat in self.flats)

    @computed_field
    @property
    def number_of_one_sharing_rooms(self) -> int:
        return sum(flat.number_of_one_sharing_rooms for flat in self.flats)

    @computed_field
    @property
    def number_of_two_sharing_rooms(self) -> int:
        return sum(flat.number_of_two_sharing_rooms for flat in self.flats)

    @computed_field
    @property
    def people_capacity(self) -> int:
        return sum(flat.people_capacity for flat in self.flats)

    @computed_field
    @property
    def booked_people(self) -> int:
        return sum(flat.booked_people for flat in self.flats)
