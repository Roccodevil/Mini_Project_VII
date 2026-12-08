from datetime import datetime

from sqlalchemy import DateTime, func, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from .config import settings


class Base(DeclarativeBase):
    pass


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


engine = create_async_engine(settings.DATABASE_URL, echo=settings.DEBUG, pool_pre_ping=True)
AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

# Import models after Base is defined to register them
from .models import (  # noqa: E402,F401
    User, Expert, Routine, RoutineItem, DailyMemory, PermanentMemory,
    Consultation, ConsultationMessage, EmergencyRequest, EmergencyMessage,
    DoctorTravelStatus, ExpertAvailability, ExpertSlot
)


async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await seed_users()


async def seed_users():
    from .auth.jwt_handler import hash_password
    from .models.user import User, UserRole

    async with AsyncSessionLocal() as session:
        for email, name, role, password in (
            ("achiever@healthai.com", "Arjun Sharma", UserRole.ACHIEVER, "Health1234"),
            ("expert@healthai.com", "Dr. Priya Mehta", UserRole.EXPERT, "Expert1234"),
        ):
            existing = await session.scalar(select(User).where(User.email == email))
            if existing:
                continue
            session.add(User(
                email=email,
                name=name,
                role=role,
                hashed_password=hash_password(password),
                onboarding_complete=True,
            ))
        await session.commit()

        expert_user = await session.scalar(select(User).where(User.email == "expert@healthai.com"))
        if expert_user:
            from .models.expert import Expert
            expert = await session.scalar(select(Expert).where(Expert.user_id == expert_user.id))
            if not expert:
                expert = Expert(
                    user_id=expert_user.id,
                    specialty="General Physician",
                    bio="Experienced physician focused on preventive care, nutrition, and recovery.",
                    experience_years=12,
                    rating=4.9,
                    total_reviews=342,
                    fee=500,
                    languages=["English", "Hindi", "Marathi"],
                    certifications=["MBBS", "MD General Medicine"],
                    verified=True,
                    online=True,
                    travel_mode=True,
                    travel_lat=19.076,
                    travel_lng=72.877,
                    travel_radius_km=25.0,
                )
                session.add(expert)
            else:
                expert.travel_mode = True
                expert.travel_radius_km = 25.0
                if expert.travel_lat is None:
                    expert.travel_lat = 19.076
                if expert.travel_lng is None:
                    expert.travel_lng = 72.877
            await session.commit()

        achiever = await session.scalar(select(User).where(User.email == "achiever@healthai.com"))
        if achiever:
            achiever.age = achiever.age or 28
            achiever.weight = achiever.weight or 78
            achiever.height = achiever.height or 175
            achiever.goal = achiever.goal or "fat_loss"

            from datetime import date
            from .models.memory import DailyMemory, PermanentMemory
            from .models.routine import Routine, RoutineItem

            memory = await session.scalar(select(DailyMemory).where(DailyMemory.user_id == achiever.id))
            if not memory:
                session.add(DailyMemory(
                    user_id=achiever.id,
                    date=date.today(),
                    goals=[
                        {"id": "g1", "title": "Morning walk", "category": "fitness"},
                        {"id": "g2", "title": "Drink 3L water", "category": "hydration"},
                        {"id": "g3", "title": "Evening workout", "category": "fitness"},
                        {"id": "g4", "title": "Meditation", "category": "mental"},
                        {"id": "g5", "title": "Sleep by 10:30 PM", "category": "recovery"},
                    ],
                    progress={"g1": True, "g2": True, "g3": False, "g4": True, "g5": False},
                    health_tips=[
                        "Maintain protein intake — aim for 1.2g per kg of body weight daily",
                        "Keep hydration consistent — drink 3L water spread through the day",
                        "Avoid screens before bed — blue light disrupts melatonin production",
                        "Include 20-30g protein at breakfast to stabilize morning energy",
                        "Take a 10-minute post-meal walk to support glucose regulation",
                    ],
                    medicine_reminders=[{"name": "Vitamin D3", "dosage": "60,000 IU", "taken": True}],
                    diet_suggestions=[
                        {"name": "Protein breakfast", "calories": 380, "protein": 25, "type": "High Protein", "time": "8:00 AM"},
                        {"name": "Balanced lunch", "calories": 520, "protein": 30, "type": "Balanced", "time": "1:00 PM"},
                        {"name": "Light dinner", "calories": 400, "protein": 20, "type": "Light", "time": "7:00 PM"},
                    ],
                    routine_snapshot=["Morning walk", "Hydration", "Workout", "Meditation"],
                    summary="2 of 5 core goals completed today",
                ))

            permanent = await session.scalar(select(PermanentMemory).where(PermanentMemory.user_id == achiever.id))
            if not permanent:
                session.add(PermanentMemory(
                    user_id=achiever.id,
                    weekly_goals=[{"title": "Complete 5 workouts", "progress": 60}, {"title": "Drink 21L water", "progress": 75}],
                    weekly_progress=[{"day": "Mon", "goals": 4}, {"day": "Tue", "goals": 3}, {"day": "Wed", "goals": 5}],
                    streak=14,
                    milestones=[{"title": "14 day streak", "date": str(date.today())}],
                    insights=["Sleep consistency improved", "Protein intake is below target"],
                ))

            routine = await session.scalar(select(Routine).where(Routine.user_id == achiever.id))
            if not routine:
                routine = Routine(user_id=achiever.id, goal="fat_loss", active=True)
                session.add(routine)
                await session.flush()
                for index, (time, activity, details, category) in enumerate((
                    ("06:30", "Morning walk", "30 minutes brisk walk", "fitness"),
                    ("07:30", "Protein breakfast", "Oats, eggs and fruit", "diet"),
                    ("13:00", "Post-lunch walk", "10 minutes", "fitness"),
                    ("17:30", "Workout", "Chest and triceps", "fitness"),
                    ("21:00", "Meditation", "10 minutes guided meditation", "mental"),
                    ("22:30", "Sleep", "No screens before sleep", "recovery"),
                )):
                    session.add(RoutineItem(routine_id=routine.id, order_index=index, time_label=time,
                                           activity=activity, details=details, category=category))
            else:
                existing_items = (await session.execute(select(RoutineItem).where(RoutineItem.routine_id == routine.id))).scalars().all()
                if len(existing_items) < 6:
                    for item in existing_items:
                        await session.delete(item)
                    await session.flush()
                    for index, (time, activity, details, category) in enumerate((
                        ("06:30", "Morning walk", "30 minutes brisk walk", "fitness"),
                        ("07:30", "Protein breakfast", "Oats, eggs and fruit", "diet"),
                        ("13:00", "Post-lunch walk", "10 minutes", "fitness"),
                        ("17:30", "Workout", "Chest and triceps", "fitness"),
                        ("21:00", "Meditation", "10 minutes guided meditation", "mental"),
                        ("22:30", "Sleep", "No screens before sleep", "recovery"),
                    )):
                        session.add(RoutineItem(routine_id=routine.id, order_index=index, time_label=time,
                                               activity=activity, details=details, category=category))
            await session.commit()
