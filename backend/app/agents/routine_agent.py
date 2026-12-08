import json

from ..services import groq_service


DEFAULT_ROUTINES = {
    "fat_loss": [
        {"activity": "Morning walk", "time": "07:00", "category": "exercise", "duration_minutes": 30, "details": "30-minute brisk walk to kickstart metabolism"},
        {"activity": "High-protein breakfast", "time": "08:30", "category": "diet", "duration_minutes": 15, "details": "Eggs, oats, or Greek yogurt with fruit"},
        {"activity": "Mid-day hydration", "time": "12:00", "category": "general", "duration_minutes": 5, "details": "Drink 500ml water before lunch"},
        {"activity": "Strength training", "time": "18:00", "category": "exercise", "duration_minutes": 45, "details": "Full-body resistance workout"},
        {"activity": "Light dinner", "time": "20:00", "category": "diet", "duration_minutes": 20, "details": "Grilled protein with vegetables"},
    ],
    "muscle_gain": [
        {"activity": "Protein breakfast", "time": "07:30", "category": "diet", "duration_minutes": 15, "details": "Protein-rich breakfast with eggs and toast"},
        {"activity": "Resistance training", "time": "17:00", "category": "exercise", "duration_minutes": 60, "details": "Hypertrophy-focused weight training"},
        {"activity": "Post-workout shake", "time": "18:15", "category": "diet", "duration_minutes": 10, "details": "Protein shake with banana"},
        {"activity": "Recovery stretch", "time": "21:00", "category": "recovery", "duration_minutes": 15, "details": "Full-body stretching routine"},
    ],
    "injury_recovery": [
        {"activity": "Gentle mobility", "time": "08:00", "category": "recovery", "duration_minutes": 20, "details": "Gentle joint mobility exercises"},
        {"activity": "Physio exercises", "time": "14:00", "category": "recovery", "duration_minutes": 30, "details": "Prescribed rehabilitation movements"},
        {"activity": "Rest and ice", "time": "20:00", "category": "recovery", "duration_minutes": 15, "details": "Ice therapy and elevation if needed"},
    ],
    "diet_routine": [
        {"activity": "Balanced breakfast", "time": "08:00", "category": "diet", "duration_minutes": 15, "details": "Whole grains, protein, and fruit"},
        {"activity": "Mid-morning snack", "time": "10:30", "category": "diet", "duration_minutes": 10, "details": "Nuts or fruit"},
        {"activity": "Balanced lunch", "time": "13:00", "category": "diet", "duration_minutes": 20, "details": "Protein, complex carbs, vegetables"},
        {"activity": "Light dinner", "time": "19:00", "category": "diet", "duration_minutes": 15, "details": "Lean protein with steamed vegetables"},
    ],
    "medical_recovery": [
        {"activity": "Medication", "time": "08:00", "category": "general", "duration_minutes": 5, "details": "Take prescribed medication as directed"},
        {"activity": "Rest", "time": "13:00", "category": "recovery", "duration_minutes": 60, "details": "Nap or rest period"},
        {"activity": "Light walk", "time": "17:00", "category": "exercise", "duration_minutes": 20, "details": "Gentle walking if cleared by doctor"},
    ],
    "general_fitness": [
        {"activity": "Morning stretch", "time": "07:00", "category": "recovery", "duration_minutes": 10, "details": "Full-body morning stretch"},
        {"activity": "Walk or cardio", "time": "18:00", "category": "exercise", "duration_minutes": 30, "details": "Brisk walk or light cardio"},
        {"activity": "Evening wind-down", "time": "21:00", "category": "recovery", "duration_minutes": 15, "details": "Relaxation and breathwork"},
    ],
}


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
    try:
        raw = await groq_service.chat([
            {"role": "system", "content": "Return strict JSON with a health routine."},
            {"role": "user", "content": prompt},
        ], response_format="json", max_tokens=1000)
        return json.loads(raw)
    except Exception:
        # Fallback to default routine when Groq is unavailable
        fallback = DEFAULT_ROUTINES.get(goal, DEFAULT_ROUTINES["general_fitness"])
        return {"routine": fallback}
