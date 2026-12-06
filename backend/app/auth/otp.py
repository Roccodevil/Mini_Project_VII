import random
import string
from typing import Optional

import redis.asyncio as aioredis

from ..config import settings

_redis: Optional[aioredis.Redis] = None


async def get_redis() -> aioredis.Redis:
    global _redis
    if _redis is None:
        _redis = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
    return _redis


def generate_otp(length: int = 6) -> str:
    return "".join(random.choices(string.digits, k=length))


async def store_otp(email: str, otp: str) -> None:
    r = await get_redis()
    key = f"otp:{email.lower()}"
    await r.setex(key, settings.OTP_EXPIRE_MINUTES * 60, otp)


async def verify_otp(email: str, otp: str) -> bool:
    r = await get_redis()
    key = f"otp:{email.lower()}"
    saved = await r.get(key)
    if saved and saved == otp:
        await r.delete(key)
        return True
    return False
