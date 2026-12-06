import socketio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import init_db
from .routers import admin, auth, availability, consultations, emergency, experts, memory, notifications, onboarding, tracking
from .services.socket_service import sio

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="HealthAI backend API",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix=f"{settings.API_PREFIX}/auth", tags=["auth"])
app.include_router(onboarding.router, prefix=f"{settings.API_PREFIX}/onboarding", tags=["onboarding"])
app.include_router(memory.router, prefix=f"{settings.API_PREFIX}/memory", tags=["memory"])
app.include_router(experts.router, prefix=f"{settings.API_PREFIX}/experts", tags=["experts"])
app.include_router(consultations.router, prefix=f"{settings.API_PREFIX}/consultations", tags=["consultations"])
app.include_router(availability.router, prefix=f"{settings.API_PREFIX}/availability", tags=["availability"])
app.include_router(emergency.router, prefix=f"{settings.API_PREFIX}/emergency", tags=["emergency"])
app.include_router(notifications.router, prefix=f"{settings.API_PREFIX}/notifications", tags=["notifications"])
app.include_router(tracking.router, prefix=f"{settings.API_PREFIX}/tracking", tags=["tracking"])
app.include_router(admin.router, prefix=f"{settings.API_PREFIX}/admin", tags=["admin"])

socket_app = socketio.ASGIApp(sio, app)


@app.get("/healthz")
async def healthz() -> dict:
    return {"status": "ok", "service": settings.APP_NAME}


@app.on_event("startup")
async def startup_event() -> None:
    await init_db()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:socket_app", host="0.0.0.0", port=8001, reload=True)
