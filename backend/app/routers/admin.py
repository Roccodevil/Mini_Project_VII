from fastapi import APIRouter

router = APIRouter()


@router.get("/stats")
async def system_stats():
    return {
        "status": "ok",
        "users": 0,
        "consultations": 0,
        "emergency_events": 0,
    }


@router.get("/health")
async def admin_health():
    return {"status": "healthy"}
