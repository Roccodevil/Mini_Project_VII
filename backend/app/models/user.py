import enum
from typing import Optional

from sqlalchemy import Boolean, Enum, Float, ForeignKey, Integer, JSON, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..database import Base, TimestampMixin


class UserRole(str, enum.Enum):
    ACHIEVER = "achiever"
    EXPERT = "expert"


class User(Base, TimestampMixin):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    hashed_password: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    name: Mapped[str] = mapped_column(String(120))
    avatar: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.ACHIEVER)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    google_id: Mapped[Optional[str]] = mapped_column(String(120), nullable=True, unique=True)
    phone: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)

    goal: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    age: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    weight: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    height: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    answers: Mapped[Optional[dict]] = mapped_column(JSON, default=dict)
    onboarding_complete: Mapped[bool] = mapped_column(Boolean, default=False)

    expert_profile: Mapped[Optional["Expert"]] = relationship(back_populates="user", uselist=False)
    routine: Mapped[Optional["Routine"]] = relationship(back_populates="user", uselist=False)
    daily_memories: Mapped[list["DailyMemory"]] = relationship(back_populates="user")
    permanent_memory: Mapped[Optional["PermanentMemory"]] = relationship(back_populates="user", uselist=False)
