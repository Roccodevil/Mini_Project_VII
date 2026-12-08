from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime, timezone

from ..auth.google_oauth import verify_google_token
from ..auth.jwt_handler import create_access_token, get_current_user, hash_password, verify_password, require_role
from ..auth.otp import generate_otp, store_otp, verify_otp
from ..config import settings
from ..database import get_db
from ..models.user import User, UserRole
from ..models.consultation import Consultation, ConsultationStatus
from ..models.expert import Expert
from ..models.memory import DailyMemory, PermanentMemory
from ..schemas.auth import GoogleLoginRequest, LoginRequest, OtpSendRequest, OtpVerifyRequest, RegisterRequest, TokenResponse
from ..services.notification_service import send_otp_email

router = APIRouter()


class ProfileUpdate(BaseModel):
    name: str | None = None
    phone: str | None = None
    age: int | None = Field(default=None, ge=0, le=150)
    weight: float | None = Field(default=None, ge=0)
    height: float | None = Field(default=None, ge=0)
    goal: str | None = None


def serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "role": user.role.value,
        "avatar": user.avatar,
        "onboardingComplete": user.onboarding_complete,
    }


@router.post("/register", response_model=TokenResponse)
async def register(payload: RegisterRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    existing = await db.scalar(select(User).where(User.email == payload.email.lower()))
    if existing:
        raise HTTPException(status_code=400, detail="User already exists")

    user = User(
        email=payload.email.lower(),
        name=payload.name,
        role=payload.role,
        hashed_password=hash_password(payload.password),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    token = create_access_token(user.id, user.role.value)
    return TokenResponse(token=token, user=serialize_user(user), onboardingComplete=user.onboarding_complete)


@router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    user = await db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user or not verify_password(payload.password, user.hashed_password or ""):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if payload.role and user.role != payload.role:
        raise HTTPException(status_code=403, detail="Role mismatch")

    token = create_access_token(user.id, user.role.value)
    return TokenResponse(token=token, user=serialize_user(user), onboardingComplete=user.onboarding_complete)


@router.post("/google", response_model=TokenResponse)
async def google_login(payload: GoogleLoginRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    info = verify_google_token(payload.token)
    email = str(info.get("email") or "").lower()
    if not email:
        raise HTTPException(status_code=400, detail="Google account email unavailable")

    user = await db.scalar(select(User).where(User.email == email))
    if not user:
        user = User(
            email=email,
            name=info.get("name") or "HealthAI User",
            role=payload.role,
            google_id=info.get("sub"),
            avatar=info.get("picture"),
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
    elif payload.role and user.role != payload.role:
        user.role = payload.role
        await db.commit()

    token = create_access_token(user.id, user.role.value)
    return TokenResponse(token=token, user=serialize_user(user), onboardingComplete=user.onboarding_complete)


@router.post("/otp/send")
async def send_otp(payload: OtpSendRequest) -> dict:
    otp = generate_otp(settings.OTP_LENGTH)
    await store_otp(payload.email, otp)
    try:
        await send_otp_email(payload.email, otp)
    except Exception:
        pass
    return {"message": "OTP sent", "email": payload.email}


@router.post("/otp/verify", response_model=TokenResponse)
async def verify_email_otp(payload: OtpVerifyRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    valid = await verify_otp(payload.email, payload.otp)
    if not valid:
        raise HTTPException(status_code=401, detail="Invalid or expired OTP")

    user = await db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user:
        user = User(email=payload.email.lower(), name="New User", role=payload.role)
        db.add(user)
        await db.commit()
        await db.refresh(user)

    token = create_access_token(user.id, user.role.value)
    return TokenResponse(token=token, user=serialize_user(user), onboardingComplete=user.onboarding_complete)


@router.get("/me")
async def get_me(current_user: User = Depends(get_current_user)) -> dict:
    return {"user": serialize_user(current_user), "onboardingComplete": current_user.onboarding_complete}


@router.put("/me", response_model=TokenResponse)
async def update_profile(payload: ProfileUpdate, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)) -> TokenResponse:
    for key, value in payload.dict(exclude_unset=True).items():
        setattr(current_user, key, value)
    db.add(current_user)
    await db.commit()
    await db.refresh(current_user)

    return TokenResponse(token=create_access_token(current_user.id, current_user.role.value), user=serialize_user(current_user), onboardingComplete=current_user.onboarding_complete)


@router.get("/export/json")
async def export_data(current_user: User = Depends(get_current_user)):
    user_data = serialize_user(current_user)
    return JSONResponse(content=user_data)


@router.patch("/profile")
async def update_profile(
    payload: ProfileUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    for field in ("name", "phone", "age", "weight", "height", "goal"):
        value = getattr(payload, field)
        if value is not None:
            setattr(current_user, field, value)
    await db.commit()
    await db.refresh(current_user)
    return {"user": serialize_user(current_user)}


@router.get("/export")
async def export_user_data(current_user: User = Depends(get_current_user)) -> JSONResponse:
    data = {
        "exportedAt": datetime.now(timezone.utc).isoformat(),
        "profile": {
            "id": current_user.id,
            "email": current_user.email,
            "name": current_user.name,
            "role": current_user.role.value,
            "phone": current_user.phone,
            "age": current_user.age,
            "weight": current_user.weight,
            "height": current_user.height,
            "goal": current_user.goal,
        },
    }
    return JSONResponse(content=data, headers={"Content-Disposition": "attachment; filename=healthai-my-data.json"})


@router.get("/api-keys")
async def get_api_keys(current_user: User = Depends(get_current_user)) -> dict:
    """Return masked API key status for the current user's configuration."""
    def mask(key: str | None) -> str:
        if not key:
            return "not_set"
        if len(key) <= 8:
            return "***"
        return f"{key[:4]}...{key[-4:]}"
    return {
        "groq_api_key": mask(settings.GROQ_API_KEY or None),
        "pinecone_api_key": mask(settings.PINECONE_API_KEY or None),
        "razorpay_key_id": mask(settings.RAZORPAY_KEY_ID or None),
        "livekit_api_key": mask(settings.LIVEKIT_API_KEY or None),
        "google_maps_key": mask(settings.GOOGLE_MAPS_KEY or None),
        "smtp_user": mask(settings.SMTP_USER or None),
        "jwt_secret": mask(settings.JWT_SECRET or None),
        "google_client_id": mask(settings.GOOGLE_CLIENT_ID or None),
    }


# ── Admin endpoints (expert role required) ──
require_expert = require_role(UserRole.EXPERT)


@router.get("/admin/users")
async def admin_list_users(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_expert),
) -> list[dict]:
    result = await db.execute(select(User).order_by(User.id.desc()))
    users = result.scalars().all()
    return [
        {
            "id": u.id,
            "email": u.email,
            "name": u.name,
            "role": u.role.value,
            "is_active": u.is_active,
            "onboarding_complete": u.onboarding_complete,
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }
        for u in users
    ]


@router.get("/admin/consultations")
async def admin_list_consultations(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_expert),
) -> list[dict]:
    result = await db.execute(select(Consultation).order_by(Consultation.id.desc()))
    consults = result.scalars().all()
    return [
        {
            "id": c.id,
            "user_id": c.user_id,
            "expert_id": c.expert_id,
            "mode": c.mode.value,
            "status": c.status.value,
            "amount": c.amount,
            "duration_minutes": c.duration_minutes,
            "created_at": c.created_at.isoformat() if c.created_at else None,
        }
        for c in consults
    ]


@router.get("/admin/experts")
async def admin_list_experts(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_expert),
) -> list[dict]:
    result = await db.execute(select(Expert).order_by(Expert.id.desc()))
    experts = result.scalars().all()
    return [
        {
            "id": e.id,
            "user_id": e.user_id,
            "specialty": e.specialty,
            "fee": e.fee,
            "rating": e.rating,
            "verified": e.verified,
            "online": e.online,
            "travel_mode": e.travel_mode,
        }
        for e in experts
    ]


@router.get("/admin/stats")
async def admin_stats(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_expert),
) -> dict:
    total_users = (await db.execute(select(User))).scalars().all()
    total_consults = (await db.execute(select(Consultation))).scalars().all()
    paid_consults = [c for c in total_consults if c.status == ConsultationStatus.PAID]
    total_revenue = sum(c.amount for c in paid_consults)
    experts = (await db.execute(select(Expert))).scalars().all()
    api_calls = len(total_consults) + len(total_users)
    return {
        "total_users": len(total_users),
        "total_experts": len(experts),
        "total_consultations": len(total_consults),
        "paid_consultations": len(paid_consults),
        "total_revenue": total_revenue,
        "online_experts": len([e for e in experts if e.online]),
        "api_calls_today": api_calls,
    }


@router.delete("/admin/users/{user_id}")
async def admin_delete_user(
    user_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_expert),
) -> dict:
    user = await db.scalar(select(User).where(User.id == user_id))
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    await db.delete(user)
    await db.commit()
    return {"message": f"User {user_id} deleted"}


@router.delete("/admin/experts/{expert_id}")
async def admin_delete_expert(
    expert_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_expert),
) -> dict:
    expert = await db.scalar(select(Expert).where(Expert.id == expert_id))
    if not expert:
        raise HTTPException(status_code=404, detail="Expert not found")
    await db.delete(expert)
    await db.commit()
    return {"message": f"Expert {expert_id} deleted"}


@router.get("/admin/api-usage")
async def admin_api_usage(
    current_user: User = Depends(require_expert),
) -> dict:
    def mask(key: str | None) -> str:
        if not key:
            return "not_set"
        if len(key) <= 8:
            return "***"
        return f"{key[:4]}...{key[-4:]}"
    return {
        "groq": {
            "configured": bool(settings.GROQ_API_KEY),
            "masked_key": mask(settings.GROQ_API_KEY or None),
            "model": settings.GROQ_MODEL,
            "status": "active" if settings.GROQ_API_KEY else "missing_key_using_fallback",
        },
        "pinecone": {
            "configured": bool(settings.PINECONE_API_KEY),
            "masked_key": mask(settings.PINECONE_API_KEY or None),
        },
        "razorpay": {
            "configured": bool(settings.RAZORPAY_KEY_ID),
            "masked_key": mask(settings.RAZORPAY_KEY_ID or None),
        },
        "livekit": {
            "configured": bool(settings.LIVEKIT_API_KEY),
            "masked_key": mask(settings.LIVEKIT_API_KEY or None),
        },
        "smtp": {
            "configured": bool(settings.SMTP_USER),
            "host": settings.SMTP_HOST,
            "port": settings.SMTP_PORT,
        },
    }
