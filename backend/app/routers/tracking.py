from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth.jwt_handler import get_current_user
from ..database import get_db
from ..models.consultation import Consultation, ConsultationStatus
from ..models.expert import Expert
from ..models.memory import DailyMemory
from ..models.routine import Routine, RoutineItem
from ..models.user import User, UserRole

router = APIRouter()


async def require_subscribed_client(db: AsyncSession, expert_user: User, client_id: int) -> User:
    expert = await db.scalar(select(Expert).where(Expert.user_id == expert_user.id))
    if expert_user.role != UserRole.EXPERT or expert is None:
        raise HTTPException(status_code=403, detail="Expert profile required")
    subscribed = await db.scalar(select(Consultation.id).where(
        Consultation.expert_id == expert.id,
        Consultation.user_id == client_id,
        Consultation.status.in_((ConsultationStatus.PAID, ConsultationStatus.ACTIVE, ConsultationStatus.COMPLETED)),
    ))
    if subscribed is None:
        raise HTTPException(status_code=403, detail="Client has not subscribed to this expert")
    client = await db.scalar(select(User).where(User.id == client_id, User.role == UserRole.ACHIEVER))
    if client is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


async def get_active_consultation(db: AsyncSession, expert: Expert, client_id: int) -> Consultation | None:
    """Get the active consultation between expert and client."""
    return await db.scalar(select(Consultation).where(
        Consultation.expert_id == expert.id,
        Consultation.user_id == client_id,
        Consultation.status.in_((ConsultationStatus.PAID, ConsultationStatus.ACTIVE)),
    ).order_by(Consultation.created_at.desc()))


@router.get("/summary")
async def tracking_summary(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    routine = await db.scalar(select(Routine).where(Routine.user_id == current_user.id))
    completed = 0
    total = 0
    if routine:
        result = await db.execute(select(RoutineItem).where(RoutineItem.routine_id == routine.id))
        items = result.scalars().all()
        total = len(items)
        completed = sum(1 for item in items if item.completed_today)
    memory = await db.scalar(select(DailyMemory).where(DailyMemory.user_id == current_user.id).order_by(DailyMemory.date.desc()))
    progress = memory.progress if memory else {}
    progress_done = sum(1 for value in progress.values() if value) if progress else completed
    progress_total = len(progress) if progress else total
    return {"steps": 0, "water_liters": 0, "sleep_hours": 0, "mood": "neutral",
            "routineCompleted": progress_done, "routineTotal": progress_total or total,
            "goalCompletionPercent": round(progress_done * 100 / (progress_total or total), 1) if (progress_total or total) else 0}


@router.post("/checkin")
async def create_checkin(payload: dict, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    return {"status": "created", "userId": current_user.id, "checkin": payload}


@router.get("/calendar")
async def calendar_data(month: str, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    try:
        year, month_number = (int(part) for part in month.split("-", 1))
        start = date(year, month_number, 1)
        if month_number == 12:
            end = date(year + 1, 1, 1)
        else:
            end = date(year, month_number + 1, 1)
    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail="Month must use YYYY-MM format")

    result = await db.execute(select(DailyMemory).where(
        DailyMemory.user_id == current_user.id,
        DailyMemory.date >= start,
        DailyMemory.date < end,
    ).order_by(DailyMemory.date))

    output = {}
    for memory in result.scalars().all():
        progress_values = list((memory.progress or {}).values())
        if progress_values:
            completed = sum(1 for value in progress_values if value)
            total = len(progress_values)
        else:
            completed = len([goal for goal in (memory.goals or []) if goal])
            total = completed
        percent = round(completed * 100 / total, 1) if total else 0
        snapshot = " ".join(str(goal).lower() for goal in (memory.routine_snapshot or []))
        workout = any(word in snapshot for word in ("workout", "walk", "run", "exercise", "gym"))
        output[memory.date.isoformat()] = {
            "percent": percent,
            "completed": completed,
            "total": total,
            "workout": workout,
            "mood": "good" if percent >= 70 else "okay" if percent >= 40 else "bad",
        }
    return output


@router.get("/report/{client_id}")
async def client_report(client_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    client = await require_subscribed_client(db, current_user, client_id)
    expert = await db.scalar(select(Expert).where(Expert.user_id == current_user.id))
    
    # Get active consultation to check subscription status
    active_consultation = await get_active_consultation(db, expert, client_id)
    
    routine = await db.scalar(select(Routine).where(Routine.user_id == client_id))
    items = []
    if routine:
        result = await db.execute(select(RoutineItem).where(RoutineItem.routine_id == routine.id).order_by(RoutineItem.order_index))
        items = [{"time": i.time_label, "activity": i.activity, "details": i.details,
                  "category": i.category, "completedToday": i.completed_today} for i in result.scalars().all()]
    memory = await db.scalar(select(DailyMemory).where(DailyMemory.user_id == client_id).order_by(DailyMemory.date.desc()))
    progress = memory.progress if memory else {}
    
    # Check if subscription is active
    subscription_active = False
    subscription_end = None
    if active_consultation:
        subscription_active = active_consultation.status in (ConsultationStatus.PAID, ConsultationStatus.ACTIVE)
        subscription_end = expert.subscription_end
    
    return {"client": {"id": client.id, "name": client.name, "email": client.email, "age": client.age,
                       "weight": client.weight, "height": client.height, "goal": client.goal},
            "routine": {"goal": routine.goal if routine else client.goal, "items": items},
            "progress": progress,
            "goalCompletionPercent": round(sum(1 for v in progress.values() if v) * 100 / len(progress), 1) if progress else 0,
            "dailyMemory": None if memory is None else {"summary": memory.summary, "healthTips": memory.health_tips or [],
                                                       "medicineReminders": memory.medicine_reminders or [],
                                                       "dietSuggestions": memory.diet_suggestions or [],
                                                       "goals": memory.goals or []},
            "permanentMemory": None,
            "subscriptionActive": subscription_active,
            "subscriptionEnd": subscription_end.isoformat() if subscription_end else None,
            "consultationStatus": active_consultation.status.value if active_consultation else None}


@router.get("/clients")
async def list_clients(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    expert = await db.scalar(select(Expert).where(Expert.user_id == current_user.id))
    if current_user.role != UserRole.EXPERT or expert is None:
        raise HTTPException(status_code=403, detail="Expert profile required")
    result = await db.execute(select(User).join(
        Consultation, Consultation.user_id == User.id
    ).where(
        Consultation.expert_id == expert.id,
        Consultation.status.in_((ConsultationStatus.PAID, ConsultationStatus.ACTIVE, ConsultationStatus.COMPLETED)),
        User.role == UserRole.ACHIEVER,
    ).distinct().order_by(User.name))
    return [{"id": u.id, "name": u.name, "email": u.email, "age": u.age, "goal": u.goal}
            for u in result.scalars().all()]


@router.patch("/progress/{goal_id}")
async def update_daily_progress(
    goal_id: str,
    payload: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    completed = bool(payload.get("completed", False))
    memory = await db.scalar(select(DailyMemory).where(
        DailyMemory.user_id == current_user.id,
        DailyMemory.date == date.today(),
    ))
    if memory is None:
        memory = DailyMemory(
            user_id=current_user.id,
            date=date.today(),
            goals=[],
            progress={},
            health_tips=[],
            medicine_reminders=[],
            diet_suggestions=[],
            routine_snapshot=[],
        )
        db.add(memory)
        await db.flush()

    progress = dict(memory.progress or {})
    progress[goal_id] = completed
    memory.progress = progress
    await db.commit()
    await db.refresh(memory)
    return {"goalId": goal_id, "completed": completed, "progress": memory.progress}
