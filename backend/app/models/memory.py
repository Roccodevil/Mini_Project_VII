from datetime import date
from typing import Optional

from sqlalchemy import Date, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..database import Base, TimestampMixin


class DailyMemory(Base, TimestampMixin):
    __tablename__ = "daily_memories"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    date: Mapped[date] = mapped_column(Date, index=True)

    goals: Mapped[list] = mapped_column(JSON, default=list)
    progress: Mapped[dict] = mapped_column(JSON, default=dict)
    health_tips: Mapped[list] = mapped_column(JSON, default=list)
    medicine_reminders: Mapped[list] = mapped_column(JSON, default=list)
    diet_suggestions: Mapped[list] = mapped_column(JSON, default=list)
    routine_snapshot: Mapped[list] = mapped_column(JSON, default=list)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    vector_id: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)

    user: Mapped["User"] = relationship(back_populates="daily_memories")


class PermanentMemory(Base, TimestampMixin):
    __tablename__ = "permanent_memories"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)

    weekly_goals: Mapped[list] = mapped_column(JSON, default=list)
    weekly_progress: Mapped[list] = mapped_column(JSON, default=list)
    streak: Mapped[int] = mapped_column(Integer, default=0)
    milestones: Mapped[list] = mapped_column(JSON, default=list)
    insights: Mapped[list] = mapped_column(JSON, default=list)
    last_weekly_update: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    vector_id: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)

    user: Mapped["User"] = relationship(back_populates="permanent_memory")
