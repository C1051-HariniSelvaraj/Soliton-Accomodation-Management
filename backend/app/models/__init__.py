from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


from .apartment import Apartment
from .flat import Flat
from .room import Room

__all__ = ["Apartment", "Base", "Flat", "Room"]
