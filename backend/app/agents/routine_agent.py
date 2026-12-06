import json

from ..services import groq_service


async def generate_routine(goal: str, context: dict) -> dict:
    prompt = f"""
    You are a health and habit coach.
    Goal: {goal}
    Context: {json.dumps(context)[:2000]}

    Return JSON only:
    {{
      "routine": [
        {{"title": "",
          "time": "08:00",
          "category": "exercise|diet|recovery|mindfulness|general",
          "duration_minutes": 30,
          "description": ""}}
      ]
    }}
    """
    raw = await groq_service.chat([
        {"role": "system", "content": "Return strict JSON with a health routine."},
        {"role": "user", "content": prompt},
    ], response_format="json", max_tokens=1000)
    try:
        return json.loads(raw)
    except Exception:
        return {"routine": []}
