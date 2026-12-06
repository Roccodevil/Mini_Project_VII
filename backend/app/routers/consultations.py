from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth.jwt_handler import get_current_user
from ..database import get_db
from ..models.consultation import Consultation, ConsultationMessage, ConsultationMode, ConsultationStatus
from ..models.expert import Expert
from ..models.user import User
from ..services.razorpay_service import create_order, verify_signature

router = APIRouter()


class ChatMessageCreate(BaseModel):
    content: str


async def get_authorized_consultation(consultation_id: int, current_user: User, db: AsyncSession) -> Consultation:
    consultation = await db.scalar(select(Consultation).where(Consultation.id == consultation_id))
    if consultation is None:
        raise HTTPException(status_code=404, detail="Consultation not found")

    expert = await db.scalar(select(Expert).where(Expert.id == consultation.expert_id))
    participant = consultation.user_id == current_user.id or (expert is not None and expert.user_id == current_user.id)
    if not participant:
        raise HTTPException(status_code=403, detail="You are not a participant in this consultation")
    if consultation.status not in (ConsultationStatus.PAID, ConsultationStatus.ACTIVE, ConsultationStatus.COMPLETED):
        raise HTTPException(status_code=403, detail="Consultation is not active")
    return consultation


@router.get("/")
async def list_user_consultations(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[dict]:
    result = await db.execute(select(Consultation).where(Consultation.user_id == current_user.id).order_by(Consultation.created_at.desc()))
    rows = result.scalars().all()
    return [
        {
            "id": item.id,
            "expertId": item.expert_id,
            "mode": item.mode.value,
            "status": item.status.value,
            "amount": item.amount,
            "roomName": item.room_name,
            "startedAt": item.started_at.isoformat() if item.started_at else None,
        }
        for item in rows
    ]


@router.post("/create")
async def create_consultation(
    expert_id: int,
    mode: str,
    duration_minutes: int = 30,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    expert = await db.scalar(select(Expert).where(Expert.id == expert_id))
    if not expert:
        raise HTTPException(status_code=404, detail="Expert not found")

    existing = await db.scalar(select(Consultation).where(
        Consultation.user_id == current_user.id,
        Consultation.expert_id == expert_id,
        Consultation.status.in_((ConsultationStatus.PAID, ConsultationStatus.ACTIVE)),
    ).order_by(Consultation.created_at.desc()))
    if existing:
        return {
            "consultationId": existing.id,
            "order": {"id": f"demo_consultation_{existing.id}"},
            "amount": expert.fee,
            "status": existing.status.value,
            "alreadySubscribed": True,
        }

    consultation = Consultation(
        user_id=current_user.id,
        expert_id=expert_id,
        mode=ConsultationMode(mode),
        duration_minutes=duration_minutes,
        amount=expert.fee,
        status=ConsultationStatus.PAID,
    )
    db.add(consultation)
    await db.commit()
    await db.refresh(consultation)

    # Demo-friendly checkout: keep the subscription usable immediately.
    # A real Razorpay order can be enabled later by replacing this block.
    try:
        order = create_order(float(expert.fee), f"consultation-{consultation.id}", {"consultation_id": str(consultation.id)})
        consultation.razorpay_order_id = order.get("id")
        await db.commit()
    except Exception:
        order = {"id": f"demo_consultation_{consultation.id}"}

    return {
        "consultationId": consultation.id,
        "order": order,
        "amount": expert.fee,
        "status": consultation.status.value,
    }


@router.post("/payment/verify")
async def verify_payment(
    order_id: str,
    payment_id: str,
    signature: str,
    consultation_id: int | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    valid = verify_signature(order_id, payment_id, signature)
    if not valid:
        raise HTTPException(status_code=400, detail="Payment verification failed")

    if consultation_id is not None:
        consultation = await db.scalar(select(Consultation).where(Consultation.id == consultation_id, Consultation.user_id == current_user.id))
        if consultation:
            consultation.status = ConsultationStatus.PAID
            consultation.razorpay_payment_id = payment_id
            await db.commit()

    return {"message": "Payment verified", "valid": True}


@router.get("/expert")
async def list_expert_consultations(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[dict]:
    expert = await db.scalar(select(Expert).where(Expert.user_id == current_user.id))
    if not expert:
        raise HTTPException(status_code=403, detail="Expert profile required")
    result = await db.execute(select(Consultation).where(Consultation.expert_id == expert.id).order_by(Consultation.created_at.desc()))
    output = []
    for item in result.scalars().all():
        client = await db.scalar(select(User).where(User.id == item.user_id))
        output.append({"id": item.id, "clientId": item.user_id, "clientName": client.name if client else "Client",
                       "mode": item.mode.value, "status": item.status.value, "amount": item.amount,
                       "startedAt": item.started_at.isoformat() if item.started_at else None,
                       "notes": item.notes})
    return output


@router.get("/{consultation_id}")
async def get_consultation(
    consultation_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    consultation = await db.scalar(select(Consultation).where(Consultation.id == consultation_id))
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation not found")
    
    expert = await db.scalar(select(Expert).where(Expert.id == consultation.expert_id))
    participant = consultation.user_id == current_user.id or (expert is not None and expert.user_id == current_user.id)
    if not participant:
        raise HTTPException(status_code=403, detail="You are not a participant in this consultation")
    
    client = await db.scalar(select(User).where(User.id == consultation.user_id))
    return {
        "id": consultation.id,
        "expertId": consultation.expert_id,
        "mode": consultation.mode.value,
        "status": consultation.status.value,
        "amount": consultation.amount,
        "roomName": consultation.room_name,
        "startedAt": consultation.started_at.isoformat() if consultation.started_at else None,
        "endedAt": consultation.ended_at.isoformat() if consultation.ended_at else None,
        "clientName": client.name if client else "Client",
    }


@router.patch("/{consultation_id}/status")
async def update_consultation_status(
    consultation_id: int,
    status: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    consultation = await get_authorized_consultation(consultation_id, current_user, db)
    try:
        consultation.status = ConsultationStatus(status)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid consultation status")
    if consultation.status == ConsultationStatus.ACTIVE:
        consultation.started_at = consultation.started_at or datetime.utcnow()
    if consultation.status == ConsultationStatus.COMPLETED:
        consultation.ended_at = datetime.utcnow()
    await db.commit()
    return {"id": consultation.id, "status": consultation.status.value}


@router.get("/{consultation_id}/messages")
async def list_chat_messages(
    consultation_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[dict]:
    await get_authorized_consultation(consultation_id, current_user, db)
    result = await db.execute(select(ConsultationMessage).where(
        ConsultationMessage.consultation_id == consultation_id
    ).order_by(ConsultationMessage.created_at))
    return [{"id": message.id, "senderId": message.sender_id, "content": message.content,
             "createdAt": message.created_at.isoformat()}
            for message in result.scalars().all()]


@router.post("/{consultation_id}/messages")
async def send_chat_message(
    consultation_id: int,
    payload: ChatMessageCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    consultation = await get_authorized_consultation(consultation_id, current_user, db)
    content = payload.content.strip()
    if not content:
        raise HTTPException(status_code=400, detail="Message cannot be empty")
    message = ConsultationMessage(consultation_id=consultation.id, sender_id=current_user.id, content=content)
    db.add(message)
    await db.commit()
    await db.refresh(message)
    return {"id": message.id, "senderId": message.sender_id, "content": message.content,
            "createdAt": message.created_at.isoformat()}
