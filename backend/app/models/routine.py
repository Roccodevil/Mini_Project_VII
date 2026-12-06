from typing import Optional

from sqlalchemy import Boolean, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..database import Base, TimestampMixin


class Routine(Base, TimestampMixin):
    __tablename__ = "routines"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    goal: Mapped[str] = mapped_column(String(50))
    active: Mapped[bool] = mapped_column(Boolean, default=True)

    user: Mapped["User"] = relationship(back_populates="routine")
    items: Mapped[list["RoutineItem"]] = relationship(back_populates="routine", cascade="all, delete-orphan", order_by="RoutineItem.order_index")


class RoutineItem(Base, TimestampMixin):
    __tablename__ = "routine_items"

    id: Mapped[int] = mapped_column(primary_key=True)
    routine_id: Mapped[int] = mapped_column(ForeignKey("routines.id"))
    order_index: Mapped[int] = mapped_column(Integer, default=0)
    time_label: Mapped[str] = mapped_column(String(20))
    activity: Mapped[str] = mapped_column(String(120))
    details: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    category: Mapped[str] = mapped_column(String(40), default="general")
    completed_today: Mapped[bool] = mapped_column(Boolean, default=False)

    routine: Mapped["Routine"] = relationship(back_populates="items")
