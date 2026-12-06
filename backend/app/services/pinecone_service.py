import hashlib
from typing import Dict, List

from pinecone import Pinecone, ServerlessSpec

from ..config import settings

_pc: Pinecone | None = None
_index = None


def _get_index():
    global _pc, _index
    if _index is None:
        _pc = Pinecone(api_key=settings.PINECONE_API_KEY)
        existing = [idx.name for idx in _pc.list_indexes()]
        if settings.PINECONE_INDEX not in existing:
            _pc.create_index(
                name=settings.PINECONE_INDEX,
                dimension=settings.EMBEDDING_DIM,
                metric="cosine",
                spec=ServerlessSpec(cloud=settings.PINECONE_CLOUD, region=settings.PINECONE_REGION),
            )
        _index = _pc.Index(settings.PINECONE_INDEX)
    return _index


def _hash_embedding(text: str) -> List[float]:
    h = hashlib.sha512(text.encode()).digest()
    values = []
    for i in range(settings.EMBEDDING_DIM):
        byte = h[i % len(h)]
        values.append((byte / 255.0) * 2 - 1)
    return values


async def upsert_memory(user_id: int, memory_type: str, text: str, metadata: Dict) -> str:
    idx = _get_index()
    vector_id = f"u{user_id}-{memory_type}-{abs(hash(text)) % 10**12}"
    idx.upsert(vectors=[{
        "id": vector_id,
        "values": _hash_embedding(text),
        "metadata": {"user_id": user_id, "type": memory_type, **metadata},
    }])
    return vector_id


async def query_memory(user_id: int, memory_type: str, query_text: str, top_k: int = 5) -> List[Dict]:
    idx = _get_index()
    resp = idx.query(
        vector=_hash_embedding(query_text),
        top_k=top_k,
        filter={"user_id": user_id, "type": memory_type},
        include_metadata=True,
    )
    return resp.get("matches", [])
