import json
from typing import TypedDict

from langgraph.graph import END, START, StateGraph

from ..services import pinecone_service
from .tools import compute_weekly_insights, generate_daily_goals


class PermanentState(TypedDict):
    user_id: int
    goal: str
    routine_items: list[dict]
    answers: dict
    key_weeks: list[dict]
    weekly_insights: dict
    vector_id: str | None


async def node_weekly(state: PermanentState) -> PermanentState:
    raw = await compute_weekly_insights.ainvoke({
        "daily_summaries": state["key_weeks"],
        "streak": len(state["key_weeks"]),
    })
    try:
        state["weekly_insights"] = json.loads(raw)
    except Exception:
        state["weekly_insights"] = {"insights": [], "weekly_goals": []}
    return state


async def node_persist(state: PermanentState) -> PermanentState:
    text = json.dumps({"goal": state["goal"], "insights": state["weekly_insights"]})
    state["vector_id"] = await pinecone_service.upsert_memory(
        user_id=state["user_id"],
        memory_type="permanent",
        text=text,
        metadata={"goal": state["goal"]},
    )
    return state


def build_permanent_graph():
    graph = StateGraph(PermanentState)
    graph.add_node("summarize_weekly", node_weekly)
    graph.add_node("persist_permanent", node_persist)

    graph.add_edge(START, "summarize_weekly")
    graph.add_edge("summarize_weekly", "persist_permanent")
    graph.add_edge("persist_permanent", END)

    return graph.compile()


permanent_graph = build_permanent_graph()
