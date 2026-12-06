from datetime import datetime, timedelta, time
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth.jwt_handler import get_current_user
from ..database import get_db
from ..models.availability import ExpertAvailability, ExpertSlot
from ..models.expert import Expert
from ..models.user import User, UserRole

router = APIRouter(tags=["availability"])


class AvailabilitySlotCreate(BaseModel):
    day_of_week: int = Field(ge=0, le=6)
    start_time: str  # HH:MM
    end_time: str  # HH:MM


class AvailabilitySlotOut(BaseModel):
    id: int
    day_of_week: int
    start_time: str
    end_time: str
    is_active: bool


class SlotCreate(BaseModel):
    start_at: datetime
    end_at: datetime


class SlotOut(BaseModel):
    id: int
    start_at: datetime
    end_at: datetime
    is_booked: bool
    consultation_id: Optional[int] = None


@router.get("/expert/{expert_id}")
async def get_expert_availability(
    expert_id: int,
    db: AsyncSession = Depends(get_db),
) -> List[AvailabilitySlotOut]:
    """Get expert's recurring weekly availability."""
    result = await db.execute(
        select(ExpertAvailability).where(
            ExpertAvailability.expert_id == expert_id,
            ExpertAvailability.is_active == True
        ).order_by(ExpertAvailability.day_of_week, ExpertAvailability.start_time)
    )
    slots = result.scalars().all()
    return [
        AvailabilitySlotOut(
            id=s.id,
            day_of_week=s.day_of_week,
            start_time=s.start_time,
            end_time=s.end_time,
            is_active=s.is_active
        )
        for s in slots
    ]


@router.get("/my-availability")
async def get_my_availability(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[AvailabilitySlotOut]:
    """Get current expert's recurring weekly availability."""
    expert = await db.scalar(select(Expert).where(Expert.user_id == current_user.id))
    if not expert:
        raise HTTPException(status_code=403, detail="Expert profile required")
    
    result = await db.execute(
        select(ExpertAvailability).where(
            ExpertAvailability.expert_id == expert.id,
            ExpertAvailability.is_active == True
        ).order_by(ExpertAvailability.day_of_week, ExpertAvailability.start_time)
    )
    slots = result.scalars().all()
    return [
        AvailabilitySlotOut(
            id=s.id,
            day_of_week=s.day_of_week,
            start_time=s.start_time,
            end_time=s.end_time,
            is_active=s.is_active
        )
        for s in slots
    ]


@router.post("/expert")
async def create_availability_slot(
    payload: AvailabilitySlotCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> AvailabilitySlotOut:
    """Add a recurring weekly availability slot (expert only)."""
    expert = await db.scalar(select(Expert).where(Expert.user_id == current_user.id))
    if not expert:
        raise HTTPException(status_code=403, detail="Expert profile required")

    slot = ExpertAvailability(
        expert_id=expert.id,
        day_of_week=payload.day_of_week,
        start_time=payload.start_time,
        end_time=payload.end_time,
    )
    db.add(slot)
    await db.commit()
    await db.refresh(slot)

    return AvailabilitySlotOut(
        id=slot.id,
        day_of_week=slot.day_of_week,
        start_time=slot.start_time,
        end_time=slot.end_time,
        is_active=slot.is_active
    )


@router.delete("/expert/{slot_id}")
async def delete_availability_slot(
    slot_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a recurring availability slot (expert only)."""
    expert = await db.scalar(select(Expert).where(Expert.user_id == current_user.id))
    if not expert:
        raise HTTPException(status_code=403, detail="Expert profile required")

    slot = await db.scalar(
        select(ExpertAvailability).where(
            ExpertAvailability.id == slot_id,
            ExpertAvailability.expert_id == expert.id
        )
    )
    if not slot:
        raise HTTPException(status_code=404, detail="Slot not found")

    await db.delete(slot)
    await db.commit()
    return {"message": "Slot deleted"}


@router.get("/slots/{expert_id}")
async def get_expert_slots(
    expert_id: int,
    from_date: datetime = Query(...),
    to_date: datetime = Query(...),
    db: AsyncSession = Depends(get_db),
) -> List[SlotOut]:
    """Get generated time slots for an expert in a date range."""
    result = await db.execute(
        select(ExpertSlot).where(
            ExpertSlot.expert_id == expert_id,
            ExpertSlot.start_at >= from_date,
            ExpertSlot.start_at < to_date,
        ).order_by(ExpertSlot.start_at)
    )
    slots = result.scalars().all()
    return [
        SlotOut(
            id=s.id,
            start_at=s.start_at,
            end_at=s.end_at,
            is_booked=s.is_booked,
            consultation_id=s.consultation_id
        )
        for s in slots
    ]


@router.post("/slots/generate")
async def generate_slots(
    days_ahead: int = 30,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate time slots from recurring availability (expert only)."""
    expert = await db.scalar(select(Expert).where(Expert.user_id == current_user.id))
    if not expert:
        raise HTTPException(status_code=403, detail="Expert profile required")

    # Get recurring availability
    result = await db.execute(
        select(ExpertAvailability).where(
            ExpertAvailability.expert_id == expert.id,
            ExpertAvailability.is_active == True
        )
    )
    recurring = result.scalars().all()

    if not recurring:
        return {"message": "No recurring availability set", "generated": 0}

    start_date = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    end_date = start_date + timedelta(days=days_ahead)
    generated = 0

    for recur in recurring:
        # Find all dates matching this day of week
        current = start_date
        while current < end_date:
            if current.weekday() == recur.day_of_week:
                start_t = time.fromisoformat(recur.start_time)
                end_t = time.fromisoformat(recur.end_time)
                slot_start = datetime.combine(current.date(), start_t)
                slot_end = datetime.combine(current.date(), end_t)

                # Check if slot already exists
                existing = await db.scalar(
                    select(ExpertSlot).where(
                        ExpertSlot.expert_id == expert.id,
                        ExpertSlot.start_at == slot_start,
                    )
                )
                if not existing:
                    slot = ExpertSlot(
                        expert_id=expert.id,
                        start_at=slot_start,
                        end_at=slot_end,
                    )
                    db.add(slot)
                    generated += 1
            current += timedelta(days=1)

    await db.commit()
    return {"message": f"Generated {generated} slots", "generated": generated}


@router.post("/slots/book")
async def book_slot(
    slot_id: int,
    mode: str,
    duration_minutes: int = 30,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Book a time slot (creates consultation)."""
    slot = await db.scalar(
        select(ExpertSlot).where(
            ExpertSlot.id == slot_id,
            ExpertSlot.is_booked == False,
        )
    )
    if not slot:
        raise HTTPException(status_code=404, detail="Slot not found or already booked")

    expert = await db.scalar(select(Expert).where(Expert.id == slot.expert_id))
    if not expert:
        raise HTTPException(status_code=404, detail="Expert not found")

    # Check if user already has active consultation with this expert
    from ..models.consultation import Consultation, ConsultationStatus
    existing = await db.scalar(
        select(Consultation).where(
            Consultation.user_id == current_user.id,
            Consultation.expert_id == expert.id,
            Consultation.status.in_((ConsultationStatus.PAID, ConsultationStatus.ACTIVE)),
        ).order_by(Consultation.created_at.desc())
    )
    if existing:
        # Return existing consultation
        return {
            "consultationId": existing.id,
            "status": existing.status.value,
            "amount": expert.fee,
            "alreadySubscribed": True,
            "slotId": slot.id,
            "slotStart": slot.start_at.isoformat(),
            "slotEnd": slot.end_at.isoformat(),
        }

    consultation = Consultation(
        user_id=current_user.id,
        expert_id=expert.id,
        mode=mode,
        duration_minutes=duration_minutes,
        amount=expert.fee,
        status=ConsultationStatus.PENDING,
    )
    db.add(consultation)
    await db.flush()

    # Mark slot as booked
    slot.is_booked = True
    slot.consultation_id = consultation.id

    await db.commit()
    await db.refresh(consultation)

    return {
        "consultationId": consultation.id,
        "status": consultation.status.value,
        "amount": expert.fee,
        "slotId": slot.id,
        "slotStart": slot.start_at.isoformat(),
        "slotEnd": slot.end_at.isoformat(),
    }


@router.get("/my-slots")
async def get_my_slots(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[SlotOut]:
    """Get expert's generated slots."""
    expert = await db.scalar(select(Expert).where(Expert.user_id == current_user.id))
    if not expert:
        raise HTTPException(status_code=403, detail="Expert profile required")

    result = await db.execute(
        select(ExpertSlot).where(
            ExpertSlot.expert_id == expert.id,
            ExpertSlot.start_at >= datetime.utcnow(),
        ).order_by(ExpertSlot.start_at)
    )
    slots = result.scalars().all()
    return [
        SlotOut(
            id=s.id,
            start_at=s.start_at,
            end_at=s.end_at,
            is_booked=s.is_booked,
            consultation_id=s.consultation_id
        )
        for s in slots
    ]