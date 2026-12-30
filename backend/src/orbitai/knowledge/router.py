from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile, status

from orbitai.ai import gateway
from orbitai.ai.embeddings import EmbeddingError
from orbitai.billing.limits import get_plan_limits
from orbitai.deps import RedisDep, SessionDep, SettingsDep, UserDep
from orbitai.knowledge import service
from orbitai.knowledge.schemas import (
    AskRequest,
    AskResponse,
    Citation,
    DocumentCreate,
    DocumentResponse,
)
from orbitai.security import OrgMatch, require_scope

router = APIRouter(prefix="/orgs/{slug}/knowledge", tags=["knowledge"])
MAX_UPLOAD_BYTES = 20 * 1024 * 1024


@router.get(
    "/documents",
    response_model=list[DocumentResponse],
    dependencies=[Depends(require_scope("org:ai:use"))],
)
async def list_documents(org: OrgMatch, session: SessionDep) -> list[DocumentResponse]:
    docs = await service.list_documents(session, org.id)
    return [DocumentResponse.model_validate(d) for d in docs]


@router.post(
    "/documents",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_scope("org:ai:use"))],
)
async def create_text_document(
    body: DocumentCreate,
    org: OrgMatch,
    session: SessionDep,
    settings: SettingsDep,
    user: UserDep,
) -> DocumentResponse:
    try:
        doc = await service.ingest_document(
            session,
            settings,
            org_id=org.id,
            user_id=user.id,
            title=body.title,
            filename=f"{body.title}.txt",
            mime="text/plain",
            data=body.text.encode("utf-8"),
        )
    except EmbeddingError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Embedding error: {exc.detail}") from exc
    except ValueError as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, str(exc)) from exc
    return DocumentResponse.model_validate(doc)


@router.post(
    "/documents/upload",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_scope("org:ai:use"))],
)
async def upload_document(
    org: OrgMatch,
    session: SessionDep,
    settings: SettingsDep,
    user: UserDep,
    file: UploadFile = File(...),
    title: str | None = Form(None),
) -> DocumentResponse:
    data = await file.read()
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "File too large (max 20MB)")

    try:
        doc = await service.ingest_document(
            session,
            settings,
            org_id=org.id,
            user_id=user.id,
            title=title or file.filename or "Untitled",
            filename=file.filename,
            mime=file.content_type or "application/octet-stream",
            data=data,
        )
    except EmbeddingError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Embedding error: {exc.detail}") from exc
    except ValueError as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, str(exc)) from exc
    return DocumentResponse.model_validate(doc)


@router.delete(
    "/documents/{doc_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_scope("org:ai:use"))],
)
async def delete_document(doc_id: UUID, org: OrgMatch, session: SessionDep) -> Response:
    ok = await service.delete_document(session, org_id=org.id, doc_id=doc_id)
    if not ok:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Document not found")
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/ask",
    response_model=AskResponse,
    dependencies=[Depends(require_scope("org:ai:use"))],
)
async def ask(
    body: AskRequest,
    org: OrgMatch,
    session: SessionDep,
    redis: RedisDep,
    settings: SettingsDep,
) -> AskResponse:
    limit = get_plan_limits(org.plan).monthly_ai_tokens
    try:
        result = await service.answer_question(
            session,
            redis,
            settings,
            org_id=org.id,
            question=body.question,
            token_limit=limit,
            model=body.model,
            top_k=body.top_k,
        )
    except service.QuotaExceededError as exc:
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Monthly AI token quota exceeded") from exc
    except EmbeddingError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Embedding error: {exc.detail}") from exc
    except gateway.LLMGatewayError as exc:
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY, f"LLM gateway error ({exc.status}): {exc.detail}"
        ) from exc

    return AskResponse(
        answer=result["answer"],
        model=result["model"],
        citations=[Citation(**c) for c in result["citations"]],
        tokens_in=result["tokens_in"],
        tokens_out=result["tokens_out"],
        cost_usd=result["cost_usd"],
    )