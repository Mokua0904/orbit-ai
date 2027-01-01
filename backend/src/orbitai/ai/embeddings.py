from __future__ import annotations

import httpx

from orbitai.settings import Settings

TIMEOUT = httpx.Timeout(60.0, connect=10.0)
BATCH_SIZE = 64


class EmbeddingError(Exception):
    def __init__(self, status: int, detail: str) -> None:
        super().__init__(f"{status}: {detail}")
        self.status = status
        self.detail = detail


async def embed_texts(settings: Settings, texts: list[str]) -> list[list[float]]:
    if not texts:
        return []
    key = settings.embedding_api_key
    if not key:
        raise EmbeddingError(503, "EMBEDDING_API_KEY or LLM_GATEWAY_API_KEY not configured")

    base = settings.embedding_base_url.rstrip("/")
    headers = {"Authorization": f"Bearer {key}", "Content-Type": "application/json"}
    out: list[list[float]] = []

    async with httpx.AsyncClient(base_url=base, timeout=TIMEOUT, headers=headers) as client:
        for i in range(0, len(texts), BATCH_SIZE):
            batch = texts[i : i + BATCH_SIZE]
            r = await client.post(
                "/embeddings",
                json={"model": settings.EMBEDDING_MODEL, "input": batch},
            )
            if r.status_code >= 400:
                raise EmbeddingError(r.status_code, r.text[:1000])
            data = r.json().get("data") or []
            data.sort(key=lambda d: d.get("index", 0))
            out.extend([list(map(float, d["embedding"])) for d in data])

    if len(out) != len(texts):
        raise EmbeddingError(502, f"Embedding count mismatch: {len(out)} != {len(texts)}")
    return out
