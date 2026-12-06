import json
from typing import Dict, List

from langchain_core.tools import tool

from ..services import groq_service, pinecone_service


@tool
async def generate_daily_goals(goal: str, routine_items: List[dict], progress: dict) -> str:
    """Create a compact set of daily goals from the user's objective and recent progress."""
    prompt = f"""
    You are a health coach. User goal: {goal}.
    Routine: {json.dumps(routine_items)[:1500]}
    Recent progress: {json.dumps(progress)[:600]}

    Return ONLY JSON: {{"goals": [{{"id":"g1","title":"...","category":"workout|diet|medicine|recovery|general"}}]}}
    Keep titles short (<=8 words), actionable.
    """
    text = await groq_service.chat([
        {"role": "system", "content": "You output strict JSON only."},
        {"role": "user", "content": prompt},
    ], response_format="json")
    return text


@tool
async def generate_health_tips(goal: str, answers: dict) -> str:
    """Generate short, actionable health tips tailored to the user's goal and onboarding answers."""
    text = await groq_service.chat([
        {"role": "system", "content": "Return only JSON: {\"tips\": [\"tip1\",\"tip2\",\"tip3\"]}"},
        {"role": "user", "content": f"Goal: {goal}. Context: {json.dumps(answers)[:500]}. 3 sharp tips (<=20 words each)."},
    ], response_format="json")
    return text


@tool
async def generate_diet_suggestions(goal: str, answers: dict) -> str:
    """Recommend meal ideas aligned to the user's goal and lifestyle preferences."""
    text = await groq_service.chat([
        {"role": "system", "content": "Return only JSON: {\"meals\":[{\"name\":\"...\",\"time\":\"08:00\",\"calories\":350,\"type\":\"breakfast|snack|lunch|dinner\"}]}"},
        {"role": "user", "content": f"Goal: {goal}. Preferences: {json.dumps(answers)[:600]}. Give 4 meals suitable for the goal."},
    ], response_format="json")
    return text


@tool
async def summarize_day_progress(goals: list, progress: dict) -> str:
    """Summarize how much of the day’s plan is complete and give a brief coaching note."""
    done = sum(1 for value in progress.values() if value)
    total = len(goals)
    text = await groq_service.chat([
        {"role": "system", "content": "You write short, motivating daily summaries."},
        {"role": "user", "content": f"Goals done: {done}/{total}. Give a 2-sentence recap + one improvement suggestion."},
    ], max_tokens=150)
    return text


@tool
async def compute_weekly_insights(daily_summaries: list, streak: int) -> str:
    """Derive a weekly pattern summary and suggest next-step goals from recent daily updates."""
    text = await groq_service.chat([
        {"role": "system", "content": "Return JSON: {\"insights\":[\"...\"],\"weekly_goals\":[{\"title\":\"...\",\"progress\":0-100,\"target\":100}]}"},
        {"role": "user", "content": f"Streak: {streak}. Summaries: {json.dumps(daily_summaries)[:2000]}. Suggest 3 insights and 3 weekly goals."},
    ], response_format="json", max_tokens=800)
    return text
