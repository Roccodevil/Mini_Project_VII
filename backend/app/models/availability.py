from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..database import Base, TimestampMixin


class ExpertAvailability(Base, TimestampMixin):
    __tablename__ = "expert_availability"

    id: Mapped[int] = mapped_column(primary_key=True)
    expert_id: Mapped[int] = mapped_column(ForeignKey("experts.id"))
    day_of_week: Mapped[int] = mapped_column(Integer)  # 0=Monday, 6=Sunday
    start_time: Mapped[str] = mapped_column(String(5))  # HH:MM format
    end_time: Mapped[str] = mapped_column(String(5))  # HH:MM format
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    expert: Mapped["Expert"] = relationship(back_populates="availability_slots")


class ExpertSlot(Base, TimestampMixin):
    __tablename__ = "expert_slots"

    id: Mapped[int] = mapped_column(primary_key=True)
    expert_id: Mapped[int] = mapped_column(ForeignKey("experts.id"))
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    is_booked: Mapped[bool] = mapped_column(Boolean, default=False)
    consultation_id: Mapped[Optional[int]] = mapped_column(ForeignKey("consultations.id"), nullable=True)

    expert: Mapped["Expert"] = relationship(back_populates="slots")
    consultation: Mapped[Optional["Consultation"]] = relationship()