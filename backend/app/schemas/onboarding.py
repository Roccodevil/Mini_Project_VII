from typing import Optional

from pydantic import BaseModel


class BasicInfo(BaseModel):
    age: Optional[int] = None
    weight: Optional[float] = None
    height: Optional[float] = None


class GenerateRoutineRequest(BaseModel):
    goal: str
    basic: BasicInfo
    answers: dict = {}
    role: str = "achiever"


class RoutineItemOut(BaseModel):
    time: str
    activity: str
    details: str = ""
    category: str = "general"


class GenerateRoutineResponse(BaseModel):
    routine: list[RoutineItemOut]


class FinalizeRequest(BaseModel):
    goal: str
    basic: BasicInfo
    answers: dict = {}
    routine: list[RoutineItemOut]
