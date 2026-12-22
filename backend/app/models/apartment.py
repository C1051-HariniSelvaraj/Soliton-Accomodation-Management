from __future__ import annotations

from datetime import datetime, timezone
from typing import TYPE_CHECKING
from uuid import UUID, uuid4

from sqlalchemy import JSON, CheckConstraint, DateTime, Index, String, Text, text
from sqlalchemy.dialects.postgresql import UUID as PostgreSQLUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from . import Base

if TYPE_CHECKING:
    from .flat import Flat


class Apartment(Base):
    __tablename__ = "apartments"
    __table_args__ = (
        CheckConstraint("total_flats >= 0", name="ck_apartments_total_flats_non_negative"),
        CheckConstraint(
            "gender_policy IN ('Any', 'Female', 'Male')",
            name="ck_apartments_gender_policy",
        ),
        Index("ix_apartments_city", "city"),
        Index("uq_apartments_name_ci", text("lower(trim(name))"), unique=True),
    )

    id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    address: Mapped[str | None] = mapped_column(String(500), nullable=True)
    google_maps_link: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    city: Mapped[str] = mapped_column(String(100), nullable=False)
    total_flats: Mapped[int] = mapped_column(nullable=False)
    gender_policy: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="Any",
        server_default=text("'Any'"),
    )
    amenities: Mapped[list[str]] = mapped_column(
        JSON,
        nullable=False,
        default=list,
        server_default=text("'[]'"),
    )
    room_instructions: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_by: Mapped[UUID | None] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        nullable=True,
    )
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

    flats: Mapped[list[Flat]] = relationship(
        back_populates="apartment",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
