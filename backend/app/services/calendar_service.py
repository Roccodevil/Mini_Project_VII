from typing import Dict


async def create_calendar_event(
    title: str, description: str, when_iso: str, duration_minutes: int = 30
) -> Dict:
    return {
        "title": title,
        "description": description,
        "start": when_iso,
        "duration_minutes": duration_minutes,
        "status": "stubbed",
    }
