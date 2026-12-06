import json
from typing import Optional, TypedDict

from langgraph.graph import END, START, StateGraph

from ..services import pinecone_service
from .tools import (
    generate_daily_goals,
    generate_diet_suggestions,
    generate_health_tips,
    summarize_day_progress,
)


class DailyState(TypedDict):
    user_id: int
    goal: str
    routine_items: list[dict]
    answers: dict
    previous_goals: list[dict]
    previous_progress: dict
    goals: list[dict]
    health_tips: list[str]
    diet_suggestions: list[dict]
    summary: str
    vector_id: Optional[str]


async def node_goals(state: DailyState) -> DailyState:
    raw = await generate_daily_goals.ainvoke({
        "goal": state["goal"],
        "routine_items": state["routine_items"],
        "progress": state["previous_progress"],
    })
    try:
        data = json.loads(raw)
        state["goals"] = data.get("goals", [])
    except Exception:
        state["goals"] = []
    return state


async def node_tips(state: DailyState) -> DailyState:
    raw = await generate_health_tips.ainvoke({"goal": state["goal"], "answers": state["answers"]})
    try:
        state["health_tips"] = json.loads(raw).get("tips", [])
    except Exception:
        state["health_tips"] = []
    return state


async def node_diet(state: DailyState) -> DailyState:
    raw = await generate_diet_suggestions.ainvoke({"goal": state["goal"], "answers": state["answers"]})
    try:
        state["diet_suggestions"] = json.loads(raw).get("meals", [])
    except Exception:
        state["diet_suggestions"] = []
    return state


async def node_summary(state: DailyState) -> DailyState:
    state["summary"] = await summarize_day_progress.ainvoke({
        "goals": state["goals"],
        "progress": state["previous_progress"],
    })
    return state


async def node_persist(state: DailyState) -> DailyState:
    text = json.dumps({
        "date_goals": state["goals"],
        "tips": state["health_tips"],
        "summary": state["summary"],
    })
    state["vector_id"] = await pinecone_service.upsert_memory(
        user_id=state["user_id"],
        memory_type="daily",
        text=text,
        metadata={"goal": state["goal"]},
    )
    return state


def build_daily_graph():
    graph = StateGraph(DailyState)
    graph.add_node("plan_goals", node_goals)
    graph.add_node("build_tips", node_tips)
    graph.add_node("build_diet", node_diet)
    graph.add_node("summarize_day", node_summary)
    graph.add_node("persist_daily", node_persist)

    graph.add_edge(START, "plan_goals")
    graph.add_edge("plan_goals", "build_tips")
    graph.add_edge("build_tips", "build_diet")
    graph.add_edge("build_diet", "summarize_day")
    graph.add_edge("summarize_day", "persist_daily")
    graph.add_edge("persist_daily", END)

    return graph.compile()


daily_graph = build_daily_graph()
