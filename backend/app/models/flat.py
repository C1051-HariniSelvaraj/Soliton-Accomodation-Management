from __future__ import annotations

from datetime import datetime, timezone
from typing import TYPE_CHECKING
from uuid import UUID, uuid4

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String
from sqlalchemy.dialects.postgresql import UUID as PostgreSQLUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from . import Base

if TYPE_CHECKING:
    from .apartment import Apartment
    from .room import Room


class Flat(Base):
    __tablename__ = "flats"
    __table_args__ = (
        CheckConstraint("bedrooms >= 1", name="ck_flats_bedrooms_positive"),
        Index("ix_flats_apartment_id", "apartment_id"),
        Index("ix_flats_apartment_flat_number", "apartment_id", "flat_number", unique=True),
    )

    id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )
    apartment_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("apartments.id", ondelete="CASCADE"),
        nullable=False,
    )
    flat_number: Mapped[str] = mapped_column(String(50), nullable=False)
    flat_type: Mapped[str] = mapped_column(String(50), nullable=False)
    bedrooms: Mapped[int] = mapped_column(nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    apartment: Mapped[Apartment] = relationship(back_populates="flats")
    rooms: Mapped[list[Room]] = relationship(
        back_populates="flat",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
