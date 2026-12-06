from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..auth.jwt_handler import get_current_user
from ..database import get_db
from ..models.emergency import EmergencyMessage, EmergencyRequest, EmergencyStatus
from ..models.expert import Expert
from ..models.user import User

router = APIRouter()


class EmergencyCreate(BaseModel):
    expert_id: int
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)
    message: str = Field(min_length=1)


class EmergencyStatusUpdate(BaseModel):
    status: str


class EmergencyMessageCreate(BaseModel):
    content: str = Field(min_length=1)


class EmergencyLocationUpdate(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)


@router.post("/")
async def create_emergency(
    payload: EmergencyCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    expert = await db.scalar(select(Expert).where(Expert.id == payload.expert_id))
    if not expert:
        raise HTTPException(status_code=404, detail="Expert not found")

    request = EmergencyRequest(
        user_id=current_user.id,
        expert_id=payload.expert_id,
        lat=payload.lat,
        lng=payload.lng,
        message=payload.message,
        status=EmergencyStatus.PENDING,
    )
    db.add(request)
    await db.commit()
    await db.refresh(request)
    return {"id": request.id, "status": request.status.value, "message": "Emergency request created"}


@router.get("/")
async def list_emergencies(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[dict]:
    expert = await db.scalar(select(Expert).where(Expert.user_id == current_user.id))
    if expert:
        stmt = select(EmergencyRequest).where(EmergencyRequest.expert_id == expert.id)
    else:
        stmt = select(EmergencyRequest).where(EmergencyRequest.user_id == current_user.id)
    result = await db.execute(stmt.order_by(EmergencyRequest.created_at.desc()))
    output = []
    for item in result.scalars().all():
        patient = await db.scalar(select(User).where(User.id == item.user_id))
        output.append(
            {
                "id": item.id,
                "userId": item.user_id,
                "expertId": item.expert_id,
                "patient": patient.name if patient else "Patient",
                "age": patient.age if patient else None,
                "condition": item.message,
                "lat": item.lat,
                "lng": item.lng,
                "message": item.message,
                "status": item.status.value,
                "createdAt": item.created_at.isoformat() if item.created_at else None,
            }
        )
    return output


@router.patch("/{request_id}/status")
async def update_emergency_status(
    request_id: int,
    payload: EmergencyStatusUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    item = await db.scalar(select(EmergencyRequest).where(EmergencyRequest.id == request_id))
    if not item:
        raise HTTPException(status_code=404, detail="Emergency request not found")

    expert = await db.scalar(select(Expert).where(Expert.user_id == current_user.id))
    is_expert = expert is not None and expert.id == item.expert_id
    is_patient = current_user.id == item.user_id

    if not is_expert and not is_patient:
        raise HTTPException(status_code=403, detail="Only the assigned expert or patient can update this request")

    try:
        new_status = EmergencyStatus(payload.status)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid emergency status")

    # Patients can only cancel, experts can complete or cancel
    if is_patient and not is_expert and new_status != EmergencyStatus.CANCELLED:
        raise HTTPException(status_code=403, detail="Patients can only cancel emergencies")

    item.status = new_status
    if item.status in (EmergencyStatus.COMPLETED, EmergencyStatus.CANCELLED):
        item.resolved_at = datetime.now(timezone.utc)
    await db.commit()
    return {"id": item.id, "status": item.status.value}


async def get_authorized_emergency(request_id: int, db: AsyncSession, current_user: User) -> tuple[EmergencyRequest, Expert]:
    item = await db.scalar(select(EmergencyRequest).where(EmergencyRequest.id == request_id))
    if not item:
        raise HTTPException(status_code=404, detail="Emergency request not found")
    expert = await db.scalar(select(Expert).where(Expert.id == item.expert_id))
    if expert is None:
        raise HTTPException(status_code=404, detail="Expert not found")
    if current_user.id not in (item.user_id, expert.user_id):
        raise HTTPException(status_code=403, detail="You are not a participant in this emergency")
    return item, expert


@router.get("/{request_id}/room")
async def emergency_room(request_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    item, expert = await get_authorized_emergency(request_id, db, current_user)
    if item.status != EmergencyStatus.ACCEPTED:
        raise HTTPException(status_code=409, detail="Emergency must be accepted before opening the room")
    patient = await db.scalar(select(User).where(User.id == item.user_id))
    expert_user = await db.scalar(select(User).where(User.id == expert.user_id))
    return {
        "id": item.id,
        "status": item.status.value,
        "patient": {"id": item.user_id, "name": patient.name if patient else "Patient", "lat": item.lat, "lng": item.lng},
        "expert": {"id": expert.user_id, "name": expert_user.name if expert_user else "Expert", "lat": expert.travel_lat, "lng": expert.travel_lng},
    }


@router.get("/{request_id}/messages")
async def list_emergency_messages(request_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    item, _ = await get_authorized_emergency(request_id, db, current_user)
    if item.status not in (EmergencyStatus.ACCEPTED, EmergencyStatus.COMPLETED):
        raise HTTPException(status_code=409, detail="Chat is available after the request is accepted")
    result = await db.execute(select(EmergencyMessage).where(EmergencyMessage.request_id == request_id).order_by(EmergencyMessage.created_at))
    return [{"id": m.id, "senderId": m.sender_id, "content": m.content, "createdAt": m.created_at.isoformat()} for m in result.scalars().all()]


@router.post("/{request_id}/messages")
async def send_emergency_message(request_id: int, payload: EmergencyMessageCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    item, _ = await get_authorized_emergency(request_id, db, current_user)
    if item.status not in (EmergencyStatus.ACCEPTED, EmergencyStatus.COMPLETED):
        raise HTTPException(status_code=409, detail="Chat is available after the request is accepted")
    content = payload.content.strip()
    if not content:
        raise HTTPException(status_code=400, detail="Message cannot be empty")
    message = EmergencyMessage(request_id=request_id, sender_id=current_user.id, content=content)
    db.add(message)
    await db.commit()
    await db.refresh(message)
    return {"id": message.id, "senderId": message.sender_id, "content": message.content, "createdAt": message.created_at.isoformat()}


@router.patch("/{request_id}/location")
async def update_emergency_location(request_id: int, payload: EmergencyLocationUpdate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    item, expert = await get_authorized_emergency(request_id, db, current_user)
    if item.status != EmergencyStatus.ACCEPTED:
        raise HTTPException(status_code=409, detail="Location sharing starts after acceptance")
    if current_user.id == item.user_id:
        item.lat = payload.lat
        item.lng = payload.lng
    elif current_user.id == expert.user_id:
        expert.travel_lat = payload.lat
        expert.travel_lng = payload.lng
    await db.commit()
    return {"lat": payload.lat, "lng": payload.lng}
