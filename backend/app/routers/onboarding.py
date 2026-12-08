from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel

from ..agents.routine_agent import generate_routine
from ..auth.jwt_handler import get_current_user
from ..database import get_db
from ..models.routine import Routine, RoutineItem
from ..models.user import User
from ..models.expert import Expert
from ..models.consultation import Consultation, ConsultationStatus
from ..schemas.onboarding import FinalizeRequest, GenerateRoutineRequest, GenerateRoutineResponse, RoutineItemOut

router = APIRouter()


class RoutineUpdateItem(BaseModel):
    id: int
    time: str
    activity: str
    details: str | None = None
    category: str = "general"


class RoutineReplace(BaseModel):
    user_id: int
    goal: str
    items: list[RoutineUpdateItem]


@router.post("/generate-routine", response_model=GenerateRoutineResponse)
async def generate_routine_endpoint(
    payload: GenerateRoutineRequest,
    current_user: User = Depends(get_current_user),
) -> GenerateRoutineResponse:
    result = await generate_routine(
        goal=payload.goal,
        context={"basic": payload.basic.model_dump(), "answers": payload.answers},
    )
    routine = result.get("routine", [])
    # Normalize field names: Groq returns title/description, schema expects activity/details
    normalized = []
    for item in routine:
        normalized.append({
            "time": item.get("time", ""),
            "activity": item.get("activity") or item.get("title", ""),
            "details": item.get("details") or item.get("description", ""),
            "category": item.get("category", "general"),
        })
    output = [RoutineItemOut(**item) for item in normalized]
    return GenerateRoutineResponse(routine=output)


@router.post("/finalize")
async def finalize_onboarding(
    payload: FinalizeRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    if not payload.routine:
        raise HTTPException(status_code=400, detail="Routine cannot be empty")

    existing = await db.scalar(select(Routine).where(Routine.user_id == current_user.id))
    if existing:
        await db.delete(existing)
        await db.flush()

    routine = Routine(user_id=current_user.id, goal=payload.goal, active=True)
    db.add(routine)
    await db.flush()

    for idx, item in enumerate(payload.routine):
        db.add(
            RoutineItem(
                routine_id=routine.id,
                order_index=idx,
                time_label=item.time,
                activity=item.activity,
                details=item.details,
                category=item.category,
            )
        )

    current_user.goal = payload.goal
    current_user.answers = payload.answers
    current_user.onboarding_complete = True
    await db.commit()
    return {"message": "Onboarding completed", "goal": payload.goal}


@router.get("/routine")
async def get_routine(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    routine = await db.scalar(select(Routine).where(Routine.user_id == current_user.id))
    if not routine:
        return {"goal": current_user.goal or "", "items": []}
    await db.refresh(routine, attribute_names=["items"])
    return {
        "goal": routine.goal,
        "items": [
            {
                "id": item.id,
                "time": item.time_label,
                "activity": item.activity,
                "details": item.details,
                "category": item.category,
                "completedToday": item.completed_today,
            }
            for item in routine.items
        ],
    }


async def check_active_subscription(db: AsyncSession, expert: Expert, client_id: int) -> Consultation | None:
    """Check if client has an active (PAID or ACTIVE) consultation with this expert."""
    return await db.scalar(
        select(Consultation)
        .where(
            Consultation.expert_id == expert.id,
            Consultation.user_id == client_id,
            Consultation.status.in_((ConsultationStatus.PAID, ConsultationStatus.ACTIVE)),
        )
        .order_by(Consultation.created_at.desc())
    )


@router.put("/routine")
async def replace_routine(
    payload: RoutineReplace,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    expert = await db.scalar(select(Expert).where(Expert.user_id == current_user.id))
    if not expert:
        raise HTTPException(status_code=403, detail="Only experts can update client routines")

    client = await db.scalar(select(User).where(User.id == payload.user_id))
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    # Check for ACTIVE subscription (PAID or ACTIVE only, not COMPLETED)
    active_consultation = await check_active_subscription(db, expert, client.id)
    if not active_consultation:
        raise HTTPException(status_code=403, detail="Client's subscription has ended. Routine can only be edited during active subscription.")

    routine = await db.scalar(select(Routine).where(Routine.user_id == client.id))
    if not routine:
        routine = Routine(user_id=client.id, goal=payload.goal, active=True)
        db.add(routine)
        await db.flush()
    routine.goal = payload.goal

    result = await db.execute(select(RoutineItem).where(RoutineItem.routine_id == routine.id))
    for item in result.scalars().all():
        await db.delete(item)
    await db.flush()

    for index, incoming in enumerate(payload.items):
        db.add(
            RoutineItem(
                routine_id=routine.id,
                order_index=index,
                time_label=incoming.time,
                activity=incoming.activity,
                details=incoming.details,
                category=incoming.category,
            )
        )
    await db.commit()
    return {"message": "Client routine updated", "itemCount": len(payload.items)}
