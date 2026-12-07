from functools import lru_cache

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_NAME: str = "HealthAI"
    API_PREFIX: str = "/api"
    DEBUG: bool = True
    FRONTEND_URL: str = "https://healthai-frontend.onrender.com"

    DATABASE_URL: str = "sqlite+aiosqlite:///./healthai.db"

    JWT_SECRET: str = "change-me-in-prod-use-256-bit-random"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60 * 24 * 7

    GOOGLE_CLIENT_ID: str = ""

    OTP_EXPIRE_MINUTES: int = 10
    OTP_LENGTH: int = 6

    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "llama-3.1-70b-versatile"
    GROQ_FAST_MODEL: str = "llama-3.1-8b-instant"

    PINECONE_API_KEY: str = ""
    PINECONE_INDEX: str = "healthai-memory"
    PINECONE_CLOUD: str = "aws"
    PINECONE_REGION: str = "us-east-1"
    EMBEDDING_DIM: int = 1024

    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""

    LIVEKIT_URL: str = ""
    LIVEKIT_API_KEY: str = ""
    LIVEKIT_API_SECRET: str = ""

    GOOGLE_MAPS_KEY: str = ""

    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    EMAIL_FROM: str = "noreply@healthai.app"

    REDIS_URL: str = "redis://localhost:6379/0"

    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
