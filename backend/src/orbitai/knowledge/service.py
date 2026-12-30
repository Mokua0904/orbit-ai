from __future__ import annotations

from io import BytesIO
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from orbitai.ai import gateway, quota
from orbitai.ai.embeddings import EmbeddingError, embed_texts
from orbitai.models import Document, DocumentChunk
from orbitai.settings import Settings


class QuotaExceededError(Exception):
    pass


def chunk_text(text: str, size: int = 800, overlap: int = 120) -> list[str]:
    text = text.strip()
    if not text:
        return []
    chunks: list[str] = []
    start = 0
    n = len(text)
    while start < n:
        end = min(n, start + size)
        if end < n:
            window = text[start:end]
            cut = max(window.rfind("\n\n"), window.rfind("\n"), window.rfind(". "))
            if cut > size * 0.5:
                end = start + cut + 1
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= n:
            break
        start = max(end - overlap, start + 1)
    return chunks


def extract_text(filename: str | None, mime: str, data: bytes) -> str:
    name = (filename or "").lower()
    if mime.startswith("text/") or name.endswith((".txt", ".md", ".csv", ".json")):
        return data.decode("utf-8", errors="replace")
    if name.endswith(".pdf") or mime == "application/pdf":
        from pypdf import PdfReader

        reader = PdfReader(BytesIO(data))
        return "\n".join((p.extract_text() or "") for p in reader.pages)
    if name.endswith(".docx") or "wordprocessingml" in mime:
        from docx import Document as DocxDocument

        doc = DocxDocument(BytesIO(data))
        return "\n".join(p.text for p in doc.paragraphs)
    raise ValueError(f"Unsupported file type: {mime or name}")


async def ingest_document(
    session: AsyncSession,
    settings: Settings,
    *,
    org_id: UUID,
    user_id: UUID,
    title: str,
    filename: str | None,
    mime: str,
    data: bytes,
) -> Document:
    doc = Document(
        org_id=org_id,
        created_by=user_id,
        title=title[:255],
        filename=filename,
        mime_type=mime or "application/octet-stream",
        size_bytes=len(data),
        status="processing",
    )
    session.add(doc)
    await session.flush()

    try:
        text = extract_text(filename, mime, data)
        chunks = chunk_text(text, settings.RAG_CHUNK_SIZE, settings.RAG_CHUNK_OVERLAP)
        if not chunks:
            raise ValueError("No text extracted from document")
        vectors = await embed_texts(settings, chunks)
        for idx, (chunk, vec) in enumerate(zip(chunks, vectors)):
            session.add(
                DocumentChunk(
                    document_id=doc.id,
                    org_id=org_id,
                    chunk_index=idx,
                    content=chunk,
                    token_count=max(1, len(chunk) // 4),
                    embedding=vec,
                )
            )
        doc.raw_text = text
        doc.status = "ready"
        await session.flush()
        return doc
    except Exception as exc:
        doc.status = "error"
        doc.error = str(exc)[:2000]
        await session.flush()
        raise


async def list_documents(session: AsyncSession, org_id: UUID) -> list[Document]:
    stmt = select(Document).where(Document.org_id == org_id).order_by(Document.created_at.desc())
    return list((await session.execute(stmt)).scalars().all())


async def delete_document(session: AsyncSession, *, org_id: UUID, doc_id: UUID) -> bool:
    doc = await session.get(Document, doc_id)
    if doc is None or doc.org_id != org_id:
        return False
    await session.delete(doc)
    await session.flush()
    return True


async def search_chunks(
    session: AsyncSession,
    settings: Settings,
    *,
    org_id: UUID,
    query: str,
    top_k: int | None = None,
) -> list[tuple[DocumentChunk, Document, float]]:
    top_k = top_k or settings.RAG_TOP_K
    [qvec] = await embed_texts(settings, [query])
    distance = DocumentChunk.embedding.cosine_distance(qvec)
    stmt = (
        select(DocumentChunk, Document, distance.label("distance"))
        .join(Document, Document.id == DocumentChunk.document_id)
        .where(DocumentChunk.org_id == org_id, Document.status == "ready")
        .order_by(distance)
        .limit(top_k)
    )
    rows = (await session.execute(stmt)).all()
    return [(c, d, float(1.0 - dist)) for c, d, dist in rows]


async def answer_question(
    session: AsyncSession,
    redis,
    settings: Settings,
    *,
    org_id: UUID,
    question: str,
    token_limit: int,
    model: str | None = None,
    top_k: int | None = None,
) -> dict:
    reserve = 4_000
    if not await quota.check_and_reserve(redis, org_id, estimate=reserve, limit=token_limit):
        raise QuotaExceededError()

    try:
        results = await search_chunks(session, settings, org_id=org_id, query=question, top_k=top_k)
        blocks: list[str] = []
        citations: list[dict] = []
        for chunk, doc, score in results:
            blocks.append(f"[{doc.title} #{chunk.chunk_index}]\n{chunk.content}")
            citations.append(
                {
                    "document_id": str(doc.id),
                    "title": doc.title,
                    "chunk_index": chunk.chunk_index,
                    "score": round(score, 4),
                    "snippet": chunk.content[:300],
                }
            )

        context = "\n\n---\n\n".join(blocks) if blocks else "No relevant documents found."
        messages = [
            {
                "role": "system",
                "content": (
                    "Answer using only the provided context. "
                    "Cite sources as [Document Title #chunk]. "
                    "If the context is insufficient, say so."
                ),
            },
            {"role": "user", "content": f"Context:\n{context}\n\nQuestion: {question}"},
        ]

        result = await gateway.chat_completion(
            settings,
            model=model or settings.AI_DEFAULT_MODEL,
            messages=messages,
            temperature=0.2,
        )

        actual = result.tokens_in + result.tokens_out
        await quota.refund(redis, org_id, delta=actual - reserve)

        return {
            "answer": result.text,
            "model": result.model,
            "citations": citations,
            "tokens_in": result.tokens_in,
            "tokens_out": result.tokens_out,
            "cost_usd": str(result.cost_usd),
        }
    except Exception:
        await quota.refund(redis, org_id, delta=-reserve)
        raise