from sqlalchemy import select

from ..database import AsyncSessionLocal
from ..models.expert import Expert
from ..models.user import User, UserRole


async def seed_experts() -> None:
    async with AsyncSessionLocal() as db:
        for i in range(1, 4):
            existing = await db.scalar(select(User).where(User.email == f"expert{i}@healthai.app"))
            if existing is None:
                user = User(
                    email=f"expert{i}@healthai.app",
                    name=f"Dr. Expert {i}",
                    role=UserRole.EXPERT,
                    hashed_password="demo-password",
                    onboarding_complete=True,
                )
                db.add(user)
                await db.flush()
            else:
                user = existing

            expert = await db.scalar(select(Expert).where(Expert.user_id == user.id))
            if expert is None:
                db.add(
                    Expert(
                        user_id=user.id,
                        specialty=["cardiology", "general care", "nutrition"][i % 3],
                        bio="Verified health expert for routine and emergency care.",
                        experience_years=8 + i,
                        rating=4.8 + (i * 0.1),
                        fee=799 + i * 149,
                        languages=["English", "Hindi"],
                        verified=True,
                        online=True,
                        travel_mode=True,
                        travel_lat=12.9716 + i * 0.01,
                        travel_lng=77.5946 + i * 0.02,
                    )
                )
        await db.commit()
