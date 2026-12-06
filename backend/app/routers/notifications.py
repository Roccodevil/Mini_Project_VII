from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth.jwt_handler import get_current_user
from ..database import get_db
from ..models.consultation import Consultation
from ..models.emergency import EmergencyRequest
from ..models.expert import Expert
from ..models.user import User

router = APIRouter()


@router.get("/")
async def list_notifications(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    items = []

    expert = await db.scalar(select(Expert).where(Expert.user_id == current_user.id))
    if expert:
        emergencies = (await db.execute(select(EmergencyRequest).where(
            EmergencyRequest.expert_id == expert.id
        ).order_by(EmergencyRequest.created_at.desc()).limit(10))).scalars().all()
        for request in emergencies:
            patient = await db.scalar(select(User).where(User.id == request.user_id))
            items.append({
                "id": f"emergency-{request.id}",
                "title": "Emergency assistance request",
                "message": f"{patient.name if patient else 'A patient'} requested help: {request.message}",
                "type": "emergency",
                "createdAt": request.created_at.isoformat() if request.created_at else None,
            })

        consultations = (await db.execute(select(Consultation).where(
            Consultation.expert_id == expert.id
        ).order_by(Consultation.created_at.desc()).limit(10))).scalars().all()
        for consultation in consultations:
            patient = await db.scalar(select(User).where(User.id == consultation.user_id))
            items.append({
                "id": f"consultation-{consultation.id}",
                "title": "New expert subscription",
                "message": f"{patient.name if patient else 'A patient'} subscribed for {consultation.mode.value} consultation.",
                "type": "consultation",
                "createdAt": consultation.created_at.isoformat() if consultation.created_at else None,
            })
    else:
        consultations = (await db.execute(select(Consultation).where(
            Consultation.user_id == current_user.id
        ).order_by(Consultation.created_at.desc()).limit(10))).scalars().all()
        for consultation in consultations:
            subscribed_expert = await db.scalar(select(Expert).where(Expert.id == consultation.expert_id))
            expert_user = await db.scalar(select(User).where(User.id == subscribed_expert.user_id)) if subscribed_expert else None
            items.append({
                "id": f"consultation-{consultation.id}",
                "title": "Expert subscription active",
                "message": f"You can now chat and receive routine support from {expert_user.name if expert_user else 'your expert'}.",
                "type": "consultation",
                "createdAt": consultation.created_at.isoformat() if consultation.created_at else None,
            })

        emergencies = (await db.execute(select(EmergencyRequest).where(
            EmergencyRequest.user_id == current_user.id
        ).order_by(EmergencyRequest.created_at.desc()).limit(10))).scalars().all()
        for request in emergencies:
            items.append({
                "id": f"emergency-{request.id}",
                "title": "Emergency request update",
                "message": f"Your request is currently {request.status.value}.",
                "type": "emergency",
                "createdAt": request.created_at.isoformat() if request.created_at else None,
            })

    if not items:
        items.append({
            "id": "welcome",
            "title": "Welcome to HealthAI",
            "message": "New subscriptions, emergency requests, and routine updates will appear here.",
            "type": "system",
            "createdAt": None,
        })
    return {"items": items}


@router.post("/mark-read")
async def mark_read(current_user: User = Depends(get_current_user)):
    return {"status": "ok"}
