from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth.jwt_handler import get_current_user
from ..database import get_db
from ..models.memory import DailyMemory, PermanentMemory
from ..models.user import User

router = APIRouter()


@router.get("/daily")
async def get_daily_memory(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[dict]:
    result = await db.execute(select(DailyMemory).where(DailyMemory.user_id == current_user.id).order_by(DailyMemory.date.desc()))
    rows = result.scalars().all()
    return [
        {
            "id": item.id,
            "date": item.date.isoformat(),
            "goals": item.goals,
            "summary": item.summary,
            "progress": item.progress,
            "healthTips": item.health_tips,
            "dietSuggestions": item.diet_suggestions,
        }
        for item in rows
    ]


@router.get("/permanent")
async def get_permanent_memory(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    memory = await db.scalar(select(PermanentMemory).where(PermanentMemory.user_id == current_user.id))
    if not memory:
        return {"insights": [], "weeklyGoals": [], "streak": 0}
    return {
        "id": memory.id,
        "insights": memory.insights,
        "weeklyGoals": memory.weekly_goals,
        "weeklyProgress": memory.weekly_progress,
        "streak": memory.streak,
        "milestones": memory.milestones,
    }
