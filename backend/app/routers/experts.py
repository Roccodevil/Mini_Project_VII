from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from pydantic import BaseModel, Field

from ..auth.jwt_handler import get_current_user
from ..database import get_db
from ..models.expert import Expert
from ..models.user import User
from ..services.location_service import filter_by_radius

router = APIRouter()


class ExpertProfileUpdate(BaseModel):
    name: str | None = None
    specialty: str | None = None
    bio: str | None = None
    experience_years: int | None = Field(default=None, ge=0)
    fee: float | None = Field(default=None, ge=0)
    phone: str | None = None
    languages: list[str] | None = None
    certifications: list[str] | None = None
    online: bool | None = None


@router.get("/")
async def list_experts(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[dict]:
    result = await db.execute(select(Expert).options(selectinload(Expert.user)).order_by(Expert.rating.desc()))
    rows = result.scalars().all()
    experts = []
    for expert in rows:
        user = expert.user
        experts.append({
            "id": expert.id,
            "userId": expert.user_id,
            "name": user.name,
            "specialty": expert.specialty,
            "bio": expert.bio,
            "experienceYears": expert.experience_years,
            "rating": expert.rating,
            "fee": expert.fee,
            "languages": expert.languages or [],
            "online": expert.online,
            "travelMode": expert.travel_mode,
            "travelLat": expert.travel_lat,
            "travelLng": expert.travel_lng,
            "travelRadiusKm": expert.travel_radius_km,
            "videoEnabled": expert.video_enabled,
            "voiceEnabled": expert.voice_enabled,
            "chatEnabled": expert.chat_enabled,
        })
    return experts


@router.get("/nearby")
async def nearby_experts(
    lat: float,
    lng: float,
    radius_km: float = 25.0,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[dict]:
    # Emergency nearby results are only for experts who explicitly enabled travel mode
    # and shared a real travel location. Regular online availability is separate.
    result = await db.execute(select(Expert).options(selectinload(Expert.user)).where(
        Expert.travel_mode.is_(True),
        Expert.travel_lat.is_not(None),
        Expert.travel_lng.is_not(None),
    ))
    rows = result.scalars().all()
    points = []
    for expert in rows:
        points.append({
            "id": expert.id,
            "lat": expert.travel_lat,
            "lng": expert.travel_lng,
            "name": expert.user.name,
            "specialty": expert.specialty,
            "fee": expert.fee,
        })
    return filter_by_radius(lat, lng, points, radius_km)


@router.patch("/travel-mode")
async def update_travel_mode(
    enabled: bool,
    lat: float | None = None,
    lng: float | None = None,
    radius_km: float = 2.0,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    expert = await db.scalar(select(Expert).where(Expert.user_id == current_user.id))
    if not expert:
        raise HTTPException(status_code=404, detail="Expert profile not found")

    expert.travel_mode = enabled
    if enabled:
        if lat is not None:
            expert.travel_lat = lat
        if lng is not None:
            expert.travel_lng = lng
        expert.travel_radius_km = radius_km
    else:
        expert.travel_lat = None
        expert.travel_lng = None
        expert.travel_radius_km = radius_km
    await db.commit()
    return {"message": "Travel mode updated", "enabled": expert.travel_mode}


@router.get("/travel-mode")
async def get_travel_mode(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    expert = await db.scalar(select(Expert).where(Expert.user_id == current_user.id))
    if not expert:
        raise HTTPException(status_code=404, detail="Expert profile not found")
    return {
        "enabled": expert.travel_mode,
        "lat": expert.travel_lat,
        "lng": expert.travel_lng,
        "radius_km": expert.travel_radius_km,
    }


@router.get("/me")
async def get_my_expert_profile(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    expert = await db.scalar(select(Expert).where(Expert.user_id == current_user.id))
    if not expert:
        raise HTTPException(status_code=404, detail="Expert profile not found")
    return {
        "id": expert.id,
        "userId": expert.user_id,
        "name": current_user.name,
        "specialty": expert.specialty,
        "bio": expert.bio,
        "experienceYears": expert.experience_years,
        "rating": expert.rating,
        "fee": expert.fee,
        "languages": expert.languages or [],
        "online": expert.online,
        "travelMode": expert.travel_mode,
        "travelLat": expert.travel_lat,
        "travelLng": expert.travel_lng,
        "travelRadiusKm": expert.travel_radius_km,
        "videoEnabled": expert.video_enabled,
        "voiceEnabled": expert.voice_enabled,
        "chatEnabled": expert.chat_enabled,
        "subscriptionEnd": expert.subscription_end.isoformat() if expert.subscription_end else None,
    }


@router.patch("/profile")
async def update_expert_profile(
    payload: ExpertProfileUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    expert = await db.scalar(select(Expert).where(Expert.user_id == current_user.id))
    if not expert:
        expert = Expert(user_id=current_user.id, specialty=payload.specialty or "General Physician")
        db.add(expert)
        await db.flush()

    for field in ("specialty", "bio", "experience_years", "fee", "languages", "certifications", "online"):
        value = getattr(payload, field)
        if value is not None:
            setattr(expert, field if field != "experience_years" else "experience_years", value)
    if payload.name:
        current_user.name = payload.name
    if payload.phone is not None:
        current_user.phone = payload.phone
    await db.commit()
    await db.refresh(expert)
    return {
        "id": expert.id,
        "name": current_user.name,
        "specialty": expert.specialty,
        "bio": expert.bio,
        "experienceYears": expert.experience_years,
        "fee": expert.fee,
        "phone": current_user.phone,
        "languages": expert.languages or [],
        "certifications": expert.certifications or [],
        "online": expert.online,
    }
