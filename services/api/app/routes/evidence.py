"""Evidence acquisition, streaming quarantine upload, verification/WORM lock, and read-only preview."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Query, Request, Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .cases import get_request_id
from ..auth import CurrentUser, check_case_membership, get_current_user
from ..config import Settings, get_settings
from ..crypto import KeyManager
from ..custody import append_custody_event
from ..deps import get_key_manager, get_session, get_vault
from ..errors import ProblemException
from ..idempotency import check_idempotency, compute_request_hash, require_idempotency_key, store_idempotency
from ..models import AuditLog, Case, Evidence, EvidenceHold
from ..schemas import (
    EvidenceFinalizeRequest,
    EvidencePreviewResponse,
    EvidenceReserveRequest,
    EvidenceResponse,
)
from ..vault import LocalWormVault

router = APIRouter(prefix="/api/v1/cases/{case_id}/evidence", tags=["evidence"])


def _to_response(ev: Evidence, req_id: str, include_upload_url: bool = False) -> EvidenceResponse:
    upload_url = (
        f"/api/v1/cases/{ev.case_id}/evidence/{ev.id}/upload/{ev.upload_session_id}"
        if include_upload_url and ev.status == "pending"
        else None
    )
    return EvidenceResponse(
        id=ev.id,
        tenant_id=ev.tenant_id,
        case_id=ev.case_id,
        source=ev.source,
        upload_session_id=ev.upload_session_id,
        upload_url=upload_url,
        expected_sha256=ev.expected_sha256,
        expected_size_bytes=ev.expected_size_bytes,
        sha256=ev.sha256,
        size_bytes=ev.size_bytes,
        object_key=ev.object_key,
        object_version=ev.object_version,
        status=ev.status,
        legal_hold=ev.legal_hold,
        retain_until=ev.retain_until,
        current_custodian=ev.current_custodian,
        created_by=ev.created_by,
        created_at=ev.created_at,
        verified_at=ev.verified_at,
        request_id=req_id,
    )


@router.post("", response_model=EvidenceResponse, status_code=201)
async def reserve_evidence(
    case_id: str,
    body: EvidenceReserveRequest,
    request: Request,
    response: Response,
    user: CurrentUser = Depends(get_current_user),
    idempotency_key: str = Depends(require_idempotency_key),
    session: AsyncSession = Depends(get_session),
) -> EvidenceResponse:
    """Reserve an evidence ID and scoped upload session (custodian or owner)."""
    req_id = get_request_id(request)
    await check_case_membership(session, user, case_id, allowed_roles={"custodian", "owner"})
    req_hash = compute_request_hash(body.model_dump(mode="json"))

    replay = await check_idempotency(
        session,
        tenant_id=user.tenant_id,
        case_id=case_id,
        actor=user.subject,
        operation="reserve_evidence",
        idempotency_key=idempotency_key,
        request_hash=req_hash,
    )
    if replay is not None:
        status_code, cached_body = replay
        response.status_code = status_code
        return EvidenceResponse(**{**cached_body, "request_id": req_id})

    case = (
        await session.execute(select(Case).where(Case.id == case_id, Case.tenant_id == user.tenant_id))
    ).scalar_one_or_none()
    if case is None:
        raise ProblemException(404, "Not Found", f"Case {case_id} not found")

    retention_days = body.retention_days or case.retention_days
    retain_until = datetime.now(timezone.utc) + timedelta(days=retention_days)
    source_dict = body.source.model_dump(mode="json")
    source_dict["filename"] = body.filename

    ev = Evidence(
        id=str(uuid.uuid4()),
        tenant_id=user.tenant_id,
        case_id=case_id,
        source=source_dict,
        upload_session_id=str(uuid.uuid4()),
        expected_sha256=body.expected_sha256,
        expected_size_bytes=body.expected_size_bytes,
        status="pending",
        legal_hold=body.legal_hold,
        retain_until=retain_until,
        current_custodian=user.subject,
        created_by=user.subject,
    )
    session.add(ev)
    await session.flush()

    if body.legal_hold:
        session.add(
            EvidenceHold(
                tenant_id=user.tenant_id,
                case_id=case_id,
                evidence_id=ev.id,
                reason="Initial legal hold placed at acquisition",
                placed_by=user.subject,
                status="active",
            )
        )

    session.add(
        AuditLog(
            tenant_id=user.tenant_id,
            case_id=case_id,
            actor=user.subject,
            action="evidence.reserve",
            resource_type="evidence",
            resource_id=ev.id,
            outcome="allowed",
            metadata_json={"filename": body.filename},
        )
    )

    resp_obj = _to_response(ev, req_id, include_upload_url=True)
    await store_idempotency(
        session,
        tenant_id=user.tenant_id,
        case_id=case_id,
        actor=user.subject,
        operation="reserve_evidence",
        idempotency_key=idempotency_key,
        request_hash=req_hash,
        response_status=201,
        response_body=resp_obj.model_dump(mode="json"),
    )
    await session.commit()
    return resp_obj


@router.get("", response_model=list[EvidenceResponse])
async def list_evidence(
    case_id: str,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> list[EvidenceResponse]:
    """List evidence items for an authorised case."""
    req_id = get_request_id(request)
    await check_case_membership(session, user, case_id)
    rows = (
        await session.execute(
            select(Evidence)
            .where(Evidence.case_id == case_id, Evidence.tenant_id == user.tenant_id)
            .order_by(Evidence.created_at.desc())
        )
    ).scalars().all()
    return [_to_response(r, req_id) for r in rows]


@router.get("/{evidence_id}", response_model=EvidenceResponse)
async def get_evidence(
    case_id: str,
    evidence_id: str,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> EvidenceResponse:
    """Get evidence metadata."""
    req_id = get_request_id(request)
    await check_case_membership(session, user, case_id)
    ev = (
        await session.execute(
            select(Evidence).where(
                Evidence.id == evidence_id,
                Evidence.case_id == case_id,
                Evidence.tenant_id == user.tenant_id,
            )
        )
    ).scalar_one_or_none()
    if ev is None:
        raise ProblemException(404, "Not Found", f"Evidence {evidence_id} not found")
    return _to_response(ev, req_id, include_upload_url=(ev.status == "pending"))


@router.put("/{evidence_id}/upload/{upload_session_id}")
async def upload_evidence_bytes(
    case_id: str,
    evidence_id: str,
    upload_session_id: str,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
    vault: LocalWormVault = Depends(get_vault),
    settings: Settings = Depends(get_settings),
) -> dict[str, object]:
    """Stream evidence bytes into quarantine storage without buffering entire file in memory."""
    await check_case_membership(session, user, case_id, allowed_roles={"custodian", "owner"})
    ev = (
        await session.execute(
            select(Evidence).where(
                Evidence.id == evidence_id,
                Evidence.case_id == case_id,
                Evidence.tenant_id == user.tenant_id,
            )
        )
    ).scalar_one_or_none()
    if ev is None:
        raise ProblemException(404, "Not Found", f"Evidence {evidence_id} not found")
    if ev.status != "pending":
        raise ProblemException(409, "Conflict", f"Evidence is in state {ev.status}; upload not permitted")
    if ev.upload_session_id != upload_session_id:
        raise ProblemException(409, "Conflict", "Upload session ID mismatch")

    max_bytes = (
        min(ev.expected_size_bytes, settings.max_upload_bytes)
        if ev.expected_size_bytes is not None
        else settings.max_upload_bytes
    )
    try:
        staged = await vault.stage_stream(
            tenant_id=user.tenant_id,
            case_id=case_id,
            evidence_id=evidence_id,
            session_id=upload_session_id,
            chunks=request.stream(),
            max_bytes=max_bytes,
        )
    except ValueError as exc:
        raise ProblemException(422, "Unprocessable Entity", str(exc)) from exc

    ev.quarantine_key = staged.quarantine_key
    await session.commit()
    return {
        "evidence_id": ev.id,
        "upload_session_id": upload_session_id,
        "quarantine_key": staged.quarantine_key,
        "staged_size_bytes": staged.size_bytes,
        "staged_sha256": staged.sha256,
        "request_id": get_request_id(request),
    }


@router.post("/{evidence_id}/finalize", response_model=EvidenceResponse)
async def finalize_evidence(
    case_id: str,
    evidence_id: str,
    body: EvidenceFinalizeRequest,
    request: Request,
    response: Response,
    user: CurrentUser = Depends(get_current_user),
    idempotency_key: str = Depends(require_idempotency_key),
    session: AsyncSession = Depends(get_session),
    vault: LocalWormVault = Depends(get_vault),
    key_manager: KeyManager = Depends(get_key_manager),
) -> EvidenceResponse:
    """Verify staged object hash/size, lock WORM retention, and commit verified custody atomically."""
    req_id = get_request_id(request)
    await check_case_membership(session, user, case_id, allowed_roles={"custodian", "owner"})
    req_hash = compute_request_hash(body.model_dump(mode="json"))

    replay = await check_idempotency(
        session,
        tenant_id=user.tenant_id,
        case_id=case_id,
        actor=user.subject,
        operation=f"finalize_evidence:{evidence_id}",
        idempotency_key=idempotency_key,
        request_hash=req_hash,
    )
    if replay is not None:
        status_code, cached_body = replay
        response.status_code = status_code
        return EvidenceResponse(**{**cached_body, "request_id": req_id})

    ev = (
        await session.execute(
            select(Evidence).where(
                Evidence.id == evidence_id,
                Evidence.case_id == case_id,
                Evidence.tenant_id == user.tenant_id,
            )
        )
    ).scalar_one_or_none()
    if ev is None:
        raise ProblemException(404, "Not Found", f"Evidence {evidence_id} not found")
    if ev.status != "pending":
        raise ProblemException(409, "Conflict", f"Evidence cannot be finalized from state {ev.status}")
    if str(body.upload_session_id) != ev.upload_session_id:
        raise ProblemException(409, "Conflict", "Upload session ID mismatch")
    if not ev.quarantine_key:
        raise ProblemException(409, "Conflict", "No staged upload found; upload bytes before finalizing")

    retain_until = ev.retain_until or (datetime.now(timezone.utc) + timedelta(days=365))
    try:
        locked = await vault.verify_and_lock(
            tenant_id=user.tenant_id,
            case_id=case_id,
            evidence_id=evidence_id,
            quarantine_key=ev.quarantine_key,
            retain_until=retain_until,
        )
    except FileNotFoundError as exc:
        raise ProblemException(409, "Conflict", str(exc)) from exc

    # Verify against expected digest/size if provided
    hash_mismatch = ev.expected_sha256 is not None and locked.sha256 != ev.expected_sha256
    size_mismatch = ev.expected_size_bytes is not None and locked.size_bytes != ev.expected_size_bytes

    if hash_mismatch or size_mismatch:
        ev.status = "quarantined"
        ev.sha256 = locked.sha256
        ev.size_bytes = locked.size_bytes
        ev.object_key = locked.object_key
        ev.object_version = locked.object_version
        await append_custody_event(
            session,
            key_manager,
            tenant_id=user.tenant_id,
            case_id=case_id,
            evidence_id=evidence_id,
            actor=user.subject,
            action="quarantined",
            reason="Hash or byte-size mismatch during ingest verification",
            object_version=locked.object_version,
            digest=locked.sha256,
            extra={
                "expected_sha256": ev.expected_sha256,
                "actual_sha256": locked.sha256,
                "expected_size_bytes": ev.expected_size_bytes,
                "actual_size_bytes": locked.size_bytes,
            },
        )
        await session.commit()
        raise ProblemException(
            409,
            "Conflict",
            "Integrity verification failed: uploaded bytes do not match expected SHA-256/size; evidence quarantined",
            error_type="https://forensicnexus.org/errors/integrity-mismatch",
        )

    ev.sha256 = locked.sha256
    ev.size_bytes = locked.size_bytes
    ev.object_key = locked.object_key
    ev.object_version = locked.object_version
    ev.retain_until = locked.retain_until
    ev.status = "verified"
    ev.verified_at = datetime.now(timezone.utc)

    await append_custody_event(
        session,
        key_manager,
        tenant_id=user.tenant_id,
        case_id=case_id,
        evidence_id=evidence_id,
        actor=user.subject,
        action="acquired",
        reason=f"Acquired via {ev.source.get('acquisition_tool', 'unknown')}",
        object_version=locked.object_version,
        digest=locked.sha256,
        destination_custodian=user.subject,
    )
    await append_custody_event(
        session,
        key_manager,
        tenant_id=user.tenant_id,
        case_id=case_id,
        evidence_id=evidence_id,
        actor="system:vault-gateway",
        action="verified",
        reason="Server-side streaming SHA-256, byte count, and WORM retention verified",
        object_version=locked.object_version,
        digest=locked.sha256,
        destination_custodian=user.subject,
    )
    session.add(
        AuditLog(
            tenant_id=user.tenant_id,
            case_id=case_id,
            actor=user.subject,
            action="evidence.finalize",
            resource_type="evidence",
            resource_id=ev.id,
            outcome="allowed",
            metadata_json={"sha256": locked.sha256, "size_bytes": locked.size_bytes, "version": locked.object_version},
        )
    )

    resp_obj = _to_response(ev, req_id)
    await store_idempotency(
        session,
        tenant_id=user.tenant_id,
        case_id=case_id,
        actor=user.subject,
        operation=f"finalize_evidence:{evidence_id}",
        idempotency_key=idempotency_key,
        request_hash=req_hash,
        response_status=200,
        response_body=resp_obj.model_dump(mode="json"),
    )
    await session.commit()
    return resp_obj


@router.get("/{evidence_id}/preview", response_model=EvidencePreviewResponse)
async def preview_evidence(
    case_id: str,
    evidence_id: str,
    request: Request,
    offset: int = Query(default=0, ge=0),
    length: int = Query(default=512, ge=1, le=4096),
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
    vault: LocalWormVault = Depends(get_vault),
) -> EvidencePreviewResponse:
    """Read-only bounded hex and safe ASCII preview (never renders raw HTML)."""
    req_id = get_request_id(request)
    # Auditors cannot read raw evidence bytes by default (PRD.md)
    await check_case_membership(session, user, case_id, allowed_roles={"owner", "custodian", "examiner", "reviewer"})
    ev = (
        await session.execute(
            select(Evidence).where(
                Evidence.id == evidence_id,
                Evidence.case_id == case_id,
                Evidence.tenant_id == user.tenant_id,
            )
        )
    ).scalar_one_or_none()
    if ev is None:
        raise ProblemException(404, "Not Found", f"Evidence {evidence_id} not found")
    if ev.status != "verified" or not ev.object_key or not ev.object_version:
        raise ProblemException(409, "Conflict", f"Preview unavailable for evidence in state {ev.status}")

    raw, total_size = await vault.read_slice(ev.object_key, ev.object_version, offset, length)
    hex_dump = " ".join(f"{b:02x}" for b in raw)
    safe_ascii = "".join(chr(b) if 32 <= b <= 126 else "." for b in raw)

    session.add(
        AuditLog(
            tenant_id=user.tenant_id,
            case_id=case_id,
            actor=user.subject,
            action="evidence.preview",
            resource_type="evidence",
            resource_id=ev.id,
            outcome="allowed",
            metadata_json={"offset": offset, "length": len(raw)},
        )
    )
    await session.commit()

    return EvidencePreviewResponse(
        evidence_id=ev.id,
        offset=offset,
        length=len(raw),
        total_size_bytes=total_size,
        hex_dump=hex_dump,
        safe_ascii=safe_ascii,
        request_id=req_id,
    )
