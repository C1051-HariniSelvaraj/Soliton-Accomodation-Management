from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


from .apartment import Apartment
from .flat import Flat
from .room import Room
from .room_booking import RoomBooking
from .user import User

__all__ = ["Apartment", "Base", "Flat", "Room", "RoomBooking", "User"]
