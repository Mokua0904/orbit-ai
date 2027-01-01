from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    filename: str | None
    mime_type: str
    size_bytes: int
    status: str
    error: str | None
    created_at: datetime


class DocumentCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    text: str = Field(min_length=1)


class AskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=4000)
    model: str | None = None
    top_k: int | None = Field(default=None, ge=1, le=20)


class Citation(BaseModel):
    document_id: UUID
    title: str
    chunk_index: int
    score: float
    snippet: str


class AskResponse(BaseModel):
    answer: str
    model: str
    citations: list[Citation]
    tokens_in: int
    tokens_out: int
    cost_usd: str
