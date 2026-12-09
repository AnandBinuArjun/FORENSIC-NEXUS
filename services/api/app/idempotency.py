"""Idempotency-Key enforcement scoped to (actor, case_id, operation, idempotency_key)."""

from __future__ import annotations

from typing import Any

from fastapi import Header
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .crypto import jcs_canonicalize, sha256_hex
from .errors import ProblemException
from .models import IdempotencyKey


def require_idempotency_key(
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
) -> str:
    """Require a valid Idempotency-Key header on state-changing requests."""
    if not idempotency_key or len(idempotency_key) < 8 or len(idempotency_key) > 128:
        raise ProblemException(
            422,
            "Unprocessable Entity",
            "Mutation requires an Idempotency-Key header (8-128 characters)",
        )
    return idempotency_key


def compute_request_hash(payload: Any) -> str:
    """Compute canonical SHA-256 hash of request payload."""
    return sha256_hex(jcs_canonicalize(payload))


async def check_idempotency(
    session: AsyncSession,
    *,
    tenant_id: str,
    case_id: str | None,
    actor: str,
    operation: str,
    idempotency_key: str,
    request_hash: str,
) -> tuple[int, dict[str, Any]] | None:
    """
    Check if idempotency key was previously used.
    Returns (status, body) if exact replay; raises 409 if payload differs.
    """
    stmt = select(IdempotencyKey).where(
        IdempotencyKey.actor == actor,
        IdempotencyKey.case_id == case_id,
        IdempotencyKey.operation == operation,
        IdempotencyKey.idempotency_key == idempotency_key,
    )
    existing = (await session.execute(stmt)).scalar_one_or_none()
    if existing is None:
        return None
    if existing.request_hash != request_hash:
        raise ProblemException(
            409,
            "Conflict",
            "Idempotency-Key reused with a different request payload",
            error_type="https://forensicnexus.org/errors/idempotency-conflict",
        )
    return existing.response_status, existing.response_body


async def store_idempotency(
    session: AsyncSession,
    *,
    tenant_id: str,
    case_id: str | None,
    actor: str,
    operation: str,
    idempotency_key: str,
    request_hash: str,
    response_status: int,
    response_body: dict[str, Any],
) -> None:
    """Persist idempotency record in the same DB transaction."""
    record = IdempotencyKey(
        tenant_id=tenant_id,
        case_id=case_id,
        actor=actor,
        operation=operation,
        idempotency_key=idempotency_key,
        request_hash=request_hash,
        response_status=response_status,
        response_body=response_body,
    )
    session.add(record)
