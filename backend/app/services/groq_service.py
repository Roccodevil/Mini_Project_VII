from typing import Dict, List

from groq import AsyncGroq

from ..config import settings

_client: AsyncGroq | None = None


def get_client() -> AsyncGroq:
    global _client
    if _client is None:
        _client = AsyncGroq(api_key=settings.GROQ_API_KEY)
    return _client


async def chat(
    messages: List[Dict[str, str]],
    model: str | None = None,
    temperature: float = 0.4,
    max_tokens: int = 1500,
    response_format: str | None = None,
) -> str:
    client = get_client()
    kwargs = {
        "model": model or settings.GROQ_MODEL,
        "messages": messages,
        "temperature": temperature,
        "max_tokens": max_tokens,
    }
    if response_format == "json":
        kwargs["response_format"] = {"type": "json_object"}
    resp = await client.chat.completions.create(**kwargs)
    return resp.choices[0].message.content
