from .admin import router as admin_router
from .auth import router as auth_router
from .consultations import router as consultation_router
from .consultations import router as consultations_router
from .emergency import router as emergency_router
from .experts import router as expert_router
from .experts import router as experts_router
from .memory import router as memory_router
from .notifications import router as notifications_router
from .onboarding import router as onboarding_router
from .tracking import router as tracking_router

__all__ = [
    "admin_router",
    "auth_router",
    "consultation_router",
    "consultations_router",
    "emergency_router",
    "expert_router",
    "experts_router",
    "memory_router",
    "notifications_router",
    "onboarding_router",
    "tracking_router",
]
