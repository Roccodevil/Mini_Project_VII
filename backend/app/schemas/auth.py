from typing import Optional

from pydantic import BaseModel, EmailStr, Field

from ..models.user import UserRole


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    name: str
    role: UserRole = UserRole.ACHIEVER


class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    role: Optional[UserRole] = None


class GoogleLoginRequest(BaseModel):
    token: str
    role: UserRole = UserRole.ACHIEVER


class OtpSendRequest(BaseModel):
    email: EmailStr


class OtpVerifyRequest(BaseModel):
    email: EmailStr
    otp: str
    role: UserRole = UserRole.ACHIEVER


class TokenResponse(BaseModel):
    token: str
    user: dict
    onboardingComplete: bool = False
