import enum
from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, String, Text, Float
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..database import Base, TimestampMixin


class ConsultationMode(str, enum.Enum):
    VIDEO = "video"
    VOICE = "voice"
    CHAT = "chat"


class ConsultationStatus(str, enum.Enum):
    PENDING = "pending"
    PAID = "paid"
    ACTIVE = "active"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class Consultation(Base, TimestampMixin):
    __tablename__ = "consultations"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    expert_id: Mapped[int] = mapped_column(ForeignKey("experts.id"))
    mode: Mapped[ConsultationMode] = mapped_column(Enum(ConsultationMode))
    status: Mapped[ConsultationStatus] = mapped_column(Enum(ConsultationStatus), default=ConsultationStatus.PENDING)
    duration_minutes: Mapped[int] = mapped_column(Integer, default=30)

    amount: Mapped[float] = mapped_column(Float, default=0.0)
    razorpay_order_id: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    razorpay_payment_id: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)

    room_name: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    livekit_token: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    ended_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    messages: Mapped[list["ConsultationMessage"]] = relationship(back_populates="consultation", cascade="all, delete-orphan")


class ConsultationMessage(Base, TimestampMixin):
    __tablename__ = "consultation_messages"

    id: Mapped[int] = mapped_column(primary_key=True)
    consultation_id: Mapped[int] = mapped_column(ForeignKey("consultations.id"))
    sender_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    content: Mapped[str] = mapped_column(Text)

    consultation: Mapped["Consultation"] = relationship(back_populates="messages")
