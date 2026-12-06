from datetime import datetime
from typing import List, Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..database import Base, TimestampMixin


class Expert(Base, TimestampMixin):
    __tablename__ = "experts"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)

    specialty: Mapped[str] = mapped_column(String(80))
    bio: Mapped[str | None] = mapped_column(Text, nullable=True)
    experience_years: Mapped[int] = mapped_column(Integer, default=0)
    rating: Mapped[float] = mapped_column(Float, default=5.0)
    total_reviews: Mapped[int] = mapped_column(Integer, default=0)
    fee: Mapped[float] = mapped_column(Float, default=0.0)
    languages: Mapped[list | None] = mapped_column(JSON, default=list)
    certifications: Mapped[list | None] = mapped_column(JSON, default=list)

    verified: Mapped[bool] = mapped_column(Boolean, default=False)
    online: Mapped[bool] = mapped_column(Boolean, default=False)

    video_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    voice_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    chat_enabled: Mapped[bool] = mapped_column(Boolean, default=True)

    travel_mode: Mapped[bool] = mapped_column(Boolean, default=False)
    travel_lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    travel_lng: Mapped[float | None] = mapped_column(Float, nullable=True)
    travel_radius_km: Mapped[float] = mapped_column(Float, default=2.0)
    travel_updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    subscription_end: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    user: Mapped["User"] = relationship(back_populates="expert_profile")
    availability_slots: Mapped[List["ExpertAvailability"]] = relationship(back_populates="expert", cascade="all, delete-orphan")
    slots: Mapped[List["ExpertSlot"]] = relationship(back_populates="expert", cascade="all, delete-orphan")
