"""Custody ledger, transfers (offer/accept), manifest export, legal holds, and dual-approval disposition."""

from __future__ import annotations

import base64
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import CurrentUser, check_case_membership, get_current_user
from ..crypto import KeyManager
from ..custody import append_custody_event, build_export_manifest, verify_custody_chain
from ..deps import get_key_manager, get_session, get_vault
from ..errors import ProblemException, get_request_id
from ..idempotency import check_idempotency, compute_request_hash, require_idempotency_key, store_idempotency
from ..models import (
    AuditLog,
    CustodyCheckpoint,
    CustodyEvent,
    CustodyTransfer,
    DispositionRequest,
    Evidence,
    EvidenceHold,
    Membership,
)
from ..schemas import (
    CustodyChainResponse,
    CustodyCheckpointResponse,
    CustodyEventResponse,
    DispositionActionRequest,
    DispositionResponse,
    HoldRequest,
    HoldResponse,
    TransferAcceptRequest,
    TransferOfferRequest,
    TransferResponse,
)
from ..vault import LocalWormVault

router = APIRouter(prefix="/api/v1/cases/{case_id}/evidence/{evidence_id}", tags=["custody"])


async def _get_evidence_or_404(session: AsyncSession, tenant_id: str, case_id: str, evidence_id: str) -> Evidence:
    ev = (
        await session.execute(
            select(Evidence).where(
                Evidence.id == evidence_id,
                Evidence.case_id == case_id,
                Evidence.tenant_id == tenant_id,
            )
        )
    ).scalar_one_or_none()
    if ev is None:
        raise ProblemException(404, "Not Found", f"Evidence {evidence_id} not found")
    return ev


@router.get("/custody", response_model=CustodyChainResponse)
async def get_custody_ledger(
    case_id: str,
    evidence_id: str,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
    key_manager: KeyManager = Depends(get_key_manager),
) -> CustodyChainResponse:
    """Read custody events, checkpoints, and live chain verification status."""
    req_id = get_request_id(request)
    await check_case_membership(session, user, case_id)
    await _get_evidence_or_404(session, user.tenant_id, case_id, evidence_id)

    events = list(
        (
            await session.execute(
                select(CustodyEvent)
                .where(CustodyEvent.evidence_id == evidence_id)
                .order_by(CustodyEvent.seq.asc())
            )
        )
        .scalars()
        .all()
    )
    checkpoints = list(
        (
            await session.execute(
                select(CustodyCheckpoint)
                .where(CustodyCheckpoint.evidence_id == evidence_id)
                .order_by(CustodyCheckpoint.last_seq.asc())
            )
        )
        .scalars()
        .all()
    )
    pub_keys = key_manager.get_public_keys()
    chain_valid = verify_custody_chain(events, pub_keys)
    max_cp_seq = max((cp.last_seq for cp in checkpoints), default=0)
    max_ev_seq = max((ev.seq for ev in events), default=0)

    return CustodyChainResponse(
        evidence_id=evidence_id,
        chain_valid=chain_valid,
        uncheckpointed_tail_count=max(0, max_ev_seq - max_cp_seq),
        events=[
            CustodyEventResponse(
                tenant_id=ev.tenant_id,
                case_id=ev.case_id,
                evidence_id=ev.evidence_id,
                seq=ev.seq,
                schema_version=ev.schema_version,
                payload=ev.payload,
                prev_hash=ev.prev_hash,
                event_hash=ev.event_hash,
                signature_b64=base64.b64encode(ev.signature).decode("ascii"),
                key_id=ev.key_id,
                created_at=ev.created_at,
            )
            for ev in events
        ],
        checkpoints=[
            CustodyCheckpointResponse(
                id=cp.id,
                last_seq=cp.last_seq,
                head_event_hash=cp.head_event_hash,
                checkpoint_hash=cp.checkpoint_hash,
                signature_b64=base64.b64encode(cp.signature).decode("ascii"),
                key_id=cp.key_id,
                external_ref=cp.external_ref,
                created_at=cp.created_at,
            )
            for cp in checkpoints
        ],
        public_keys=pub_keys,
        request_id=req_id,
    )


@router.post("/transfers", response_model=TransferResponse, status_code=201)
async def offer_transfer(
    case_id: str,
    evidence_id: str,
    body: TransferOfferRequest,
    request: Request,
    response: Response,
    user: CurrentUser = Depends(get_current_user),
    idempotency_key: str = Depends(require_idempotency_key),
    session: AsyncSession = Depends(get_session),
    key_manager: KeyManager = Depends(get_key_manager),
) -> TransferResponse:
    """Offer custody transfer to another case member (custodian or owner)."""
    req_id = get_request_id(request)
    await check_case_membership(session, user, case_id, allowed_roles={"custodian", "owner"})
    req_hash = compute_request_hash(body.model_dump(mode="json"))

    replay = await check_idempotency(
        session,
        tenant_id=user.tenant_id,
        case_id=case_id,
        actor=user.subject,
        operation=f"offer_transfer:{evidence_id}",
        idempotency_key=idempotency_key,
        request_hash=req_hash,
    )
    if replay is not None:
        status_code, cached = replay
        response.status_code = status_code
        return TransferResponse(**{**cached, "request_id": req_id})

    ev = await _get_evidence_or_404(session, user.tenant_id, case_id, evidence_id)
    if ev.status != "verified":
        raise ProblemException(409, "Conflict", f"Cannot transfer evidence in state {ev.status}")

    # Verify recipient is a member of this case
    recipient_member = (
        await session.execute(
            select(Membership).where(
                Membership.case_id == case_id,
                Membership.tenant_id == user.tenant_id,
                Membership.subject == body.to_custodian,
            )
        )
    ).scalars().first()
    if recipient_member is None:
        raise ProblemException(422, "Unprocessable Entity", "Recipient must be a member of the case")

    transfer = CustodyTransfer(
        tenant_id=user.tenant_id,
        case_id=case_id,
        evidence_id=evidence_id,
        from_custodian=ev.current_custodian,
        to_custodian=body.to_custodian,
        reason=body.reason,
        status="offered",
    )
    session.add(transfer)
    await session.flush()

    await append_custody_event(
        session,
        key_manager,
        tenant_id=user.tenant_id,
        case_id=case_id,
        evidence_id=evidence_id,
        actor=user.subject,
        action="transfer_offered",
        reason=body.reason,
        object_version=ev.object_version,
        digest=ev.sha256,
        source_custodian=ev.current_custodian,
        destination_custodian=body.to_custodian,
        extra={"transfer_id": transfer.id},
    )

    resp_obj = TransferResponse(
        id=transfer.id,
        evidence_id=transfer.evidence_id,
        from_custodian=transfer.from_custodian,
        to_custodian=transfer.to_custodian,
        reason=transfer.reason,
        status=transfer.status,
        offered_at=transfer.offered_at,
        request_id=req_id,
    )
    await store_idempotency(
        session,
        tenant_id=user.tenant_id,
        case_id=case_id,
        actor=user.subject,
        operation=f"offer_transfer:{evidence_id}",
        idempotency_key=idempotency_key,
        request_hash=req_hash,
        response_status=201,
        response_body=resp_obj.model_dump(mode="json"),
    )
    await session.commit()
    return resp_obj


@router.post("/transfers/{transfer_id}/accept", response_model=TransferResponse)
async def resolve_transfer(
    case_id: str,
    evidence_id: str,
    transfer_id: str,
    body: TransferAcceptRequest,
    request: Request,
    response: Response,
    user: CurrentUser = Depends(get_current_user),
    idempotency_key: str = Depends(require_idempotency_key),
    session: AsyncSession = Depends(get_session),
    key_manager: KeyManager = Depends(get_key_manager),
) -> TransferResponse:
    """Accept or reject an offered transfer (only intended recipient may resolve)."""
    req_id = get_request_id(request)
    await check_case_membership(session, user, case_id)
    req_hash = compute_request_hash(body.model_dump(mode="json"))

    replay = await check_idempotency(
        session,
        tenant_id=user.tenant_id,
        case_id=case_id,
        actor=user.subject,
        operation=f"resolve_transfer:{transfer_id}",
        idempotency_key=idempotency_key,
        request_hash=req_hash,
    )
    if replay is not None:
        status_code, cached = replay
        response.status_code = status_code
        return TransferResponse(**{**cached, "request_id": req_id})

    ev = await _get_evidence_or_404(session, user.tenant_id, case_id, evidence_id)
    transfer = (
        await session.execute(
            select(CustodyTransfer).where(
                CustodyTransfer.id == transfer_id,
                CustodyTransfer.evidence_id == evidence_id,
                CustodyTransfer.case_id == case_id,
            )
        )
    ).scalar_one_or_none()
    if transfer is None:
        raise ProblemException(404, "Not Found", f"Transfer {transfer_id} not found")
    if transfer.status != "offered":
        raise ProblemException(409, "Conflict", f"Transfer already resolved with status {transfer.status}")
    if transfer.to_custodian != user.subject:
        raise ProblemException(403, "Forbidden", "Only the designated recipient custodian can accept or reject")

    now = datetime.now(timezone.utc)
    transfer.resolved_at = now
    transfer.resolved_by = user.subject

    if body.decision == "accept":
        transfer.status = "accepted"
        ev.current_custodian = user.subject
        action = "transfer_accepted"
    else:
        transfer.status = "rejected"
        action = "transfer_rejected"

    await append_custody_event(
        session,
        key_manager,
        tenant_id=user.tenant_id,
        case_id=case_id,
        evidence_id=evidence_id,
        actor=user.subject,
        action=action,
        reason=body.reason,
        object_version=ev.object_version,
        digest=ev.sha256,
        source_custodian=transfer.from_custodian,
        destination_custodian=transfer.to_custodian,
        extra={"transfer_id": transfer.id, "decision": body.decision},
    )

    resp_obj = TransferResponse(
        id=transfer.id,
        evidence_id=transfer.evidence_id,
        from_custodian=transfer.from_custodian,
        to_custodian=transfer.to_custodian,
        reason=transfer.reason,
        status=transfer.status,
        offered_at=transfer.offered_at,
        resolved_at=transfer.resolved_at,
        resolved_by=transfer.resolved_by,
        request_id=req_id,
    )
    await store_idempotency(
        session,
        tenant_id=user.tenant_id,
        case_id=case_id,
        actor=user.subject,
        operation=f"resolve_transfer:{transfer_id}",
        idempotency_key=idempotency_key,
        request_hash=req_hash,
        response_status=200,
        response_body=resp_obj.model_dump(mode="json"),
    )
    await session.commit()
    return resp_obj


@router.post("/export-manifest")
async def export_manifest(
    case_id: str,
    evidence_id: str,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
    idempotency_key: str = Depends(require_idempotency_key),
    session: AsyncSession = Depends(get_session),
    key_manager: KeyManager = Depends(get_key_manager),
) -> dict[str, Any]:
    """Export an offline-verifiable signed manifest for the evidence item."""
    await check_case_membership(session, user, case_id)
    ev = await _get_evidence_or_404(session, user.tenant_id, case_id, evidence_id)

    await append_custody_event(
        session,
        key_manager,
        tenant_id=user.tenant_id,
        case_id=case_id,
        evidence_id=evidence_id,
        actor=user.subject,
        action="exported",
        reason="Offline verification manifest exported",
        object_version=ev.object_version,
        digest=ev.sha256,
    )
    session.add(
        AuditLog(
            tenant_id=user.tenant_id,
            case_id=case_id,
            actor=user.subject,
            action="evidence.export_manifest",
            resource_type="evidence",
            resource_id=evidence_id,
            outcome="allowed",
            metadata_json={"idempotency_key": idempotency_key},
        )
    )
    await session.commit()

    events = list(
        (
            await session.execute(
                select(CustodyEvent).where(CustodyEvent.evidence_id == evidence_id).order_by(CustodyEvent.seq.asc())
            )
        )
        .scalars()
        .all()
    )
    checkpoints = list(
        (
            await session.execute(
                select(CustodyCheckpoint)
                .where(CustodyCheckpoint.evidence_id == evidence_id)
                .order_by(CustodyCheckpoint.last_seq.asc())
            )
        )
        .scalars()
        .all()
    )
    manifest = build_export_manifest(ev, events, checkpoints, key_manager.get_public_keys())
    manifest["request_id"] = get_request_id(request)
    return manifest


@router.post("/hold", response_model=HoldResponse, status_code=201)
async def place_hold(
    case_id: str,
    evidence_id: str,
    body: HoldRequest,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
    idempotency_key: str = Depends(require_idempotency_key),
    session: AsyncSession = Depends(get_session),
    key_manager: KeyManager = Depends(get_key_manager),
) -> HoldResponse:
    """Place a legal hold on evidence (owner only)."""
    req_id = get_request_id(request)
    await check_case_membership(session, user, case_id, allowed_roles={"owner"})
    ev = await _get_evidence_or_404(session, user.tenant_id, case_id, evidence_id)
    ev.legal_hold = True

    hold = EvidenceHold(
        tenant_id=user.tenant_id,
        case_id=case_id,
        evidence_id=evidence_id,
        reason=body.reason,
        placed_by=user.subject,
        status="active",
    )
    session.add(hold)
    await session.flush()

    await append_custody_event(
        session,
        key_manager,
        tenant_id=user.tenant_id,
        case_id=case_id,
        evidence_id=evidence_id,
        actor=user.subject,
        action="hold_placed",
        reason=body.reason,
        object_version=ev.object_version,
        digest=ev.sha256,
    )
    await session.commit()
    return HoldResponse(
        id=hold.id,
        evidence_id=hold.evidence_id,
        status=hold.status,
        reason=hold.reason,
        placed_by=hold.placed_by,
        request_id=req_id,
    )


@router.post("/hold/release", response_model=HoldResponse)
async def release_hold(
    case_id: str,
    evidence_id: str,
    body: HoldRequest,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
    idempotency_key: str = Depends(require_idempotency_key),
    session: AsyncSession = Depends(get_session),
    key_manager: KeyManager = Depends(get_key_manager),
) -> HoldResponse:
    """Dual-approval legal hold release (two distinct owners)."""
    req_id = get_request_id(request)
    await check_case_membership(session, user, case_id, allowed_roles={"owner"})
    ev = await _get_evidence_or_404(session, user.tenant_id, case_id, evidence_id)

    hold = (
        await session.execute(
            select(EvidenceHold)
            .where(EvidenceHold.evidence_id == evidence_id, EvidenceHold.status.in_(["active", "release_pending"]))
            .order_by(EvidenceHold.placed_at.desc())
            .limit(1)
        )
    ).scalar_one_or_none()
    if hold is None:
        raise ProblemException(409, "Conflict", "No active legal hold found")

    if hold.status == "active":
        hold.status = "release_pending"
        hold.release_requested_by = user.subject
        action = "hold_release_requested"
    else:
        if hold.release_requested_by == user.subject:
            raise ProblemException(409, "Conflict", "Dual approval requires a different owner to approve hold release")
        hold.status = "released"
        hold.release_approved_by = user.subject
        hold.released_at = datetime.now(timezone.utc)
        ev.legal_hold = False
        action = "hold_released"

    await append_custody_event(
        session,
        key_manager,
        tenant_id=user.tenant_id,
        case_id=case_id,
        evidence_id=evidence_id,
        actor=user.subject,
        action=action,
        reason=body.reason,
        object_version=ev.object_version,
        digest=ev.sha256,
    )
    await session.commit()
    return HoldResponse(
        id=hold.id,
        evidence_id=hold.evidence_id,
        status=hold.status,
        reason=hold.reason,
        placed_by=hold.placed_by,
        release_requested_by=hold.release_requested_by,
        release_approved_by=hold.release_approved_by,
        request_id=req_id,
    )


@router.post("/dispose", response_model=DispositionResponse)
async def dispose_evidence(
    case_id: str,
    evidence_id: str,
    body: DispositionActionRequest,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
    idempotency_key: str = Depends(require_idempotency_key),
    session: AsyncSession = Depends(get_session),
    vault: LocalWormVault = Depends(get_vault),
    key_manager: KeyManager = Depends(get_key_manager),
) -> DispositionResponse:
    """Request or dual-approve evidence disposition. Blocked by legal hold or active retention."""
    req_id = get_request_id(request)
    await check_case_membership(session, user, case_id, allowed_roles={"owner"})
    ev = await _get_evidence_or_404(session, user.tenant_id, case_id, evidence_id)

    if ev.legal_hold:
        raise ProblemException(409, "Conflict", "Disposition blocked: active legal hold on evidence")

    now = datetime.now(timezone.utc)
    if ev.retain_until is not None:
        ru = ev.retain_until if ev.retain_until.tzinfo else ev.retain_until.replace(tzinfo=timezone.utc)
        if ru > now:
            raise ProblemException(
                409, "Conflict", f"Disposition blocked: retention lock active until {ru.isoformat()}"
            )

    if body.action == "request":
        disp = DispositionRequest(
            tenant_id=user.tenant_id,
            case_id=case_id,
            evidence_id=evidence_id,
            reason=body.reason,
            requested_by=user.subject,
            status="pending",
        )
        session.add(disp)
        await session.flush()
        await append_custody_event(
            session,
            key_manager,
            tenant_id=user.tenant_id,
            case_id=case_id,
            evidence_id=evidence_id,
            actor=user.subject,
            action="disposition_requested",
            reason=body.reason,
            object_version=ev.object_version,
            digest=ev.sha256,
        )
        await session.commit()
        return DispositionResponse(
            id=disp.id,
            evidence_id=disp.evidence_id,
            status=disp.status,
            reason=disp.reason,
            requested_by=disp.requested_by,
            request_id=req_id,
        )

    # Approve & execute
    if body.disposition_id is None:
        raise ProblemException(422, "Unprocessable Entity", "disposition_id is required when action='approve'")
    disp = (
        await session.execute(
            select(DispositionRequest).where(
                DispositionRequest.id == str(body.disposition_id),
                DispositionRequest.evidence_id == evidence_id,
            )
        )
    ).scalar_one_or_none()
    if disp is None or disp.status != "pending":
        raise ProblemException(409, "Conflict", "Pending disposition request not found")
    if disp.requested_by == user.subject:
        raise ProblemException(409, "Conflict", "Dual approval requires a different owner to approve disposition")

    if not ev.object_key or not ev.object_version:
        raise ProblemException(409, "Conflict", "No vault object to dispose")

    confirmation = await vault.dispose_vault_object(ev.object_key, ev.object_version, ev.retain_until, ev.legal_hold)
    disp.status = "executed"
    disp.approved_by = user.subject
    disp.storage_confirmation = confirmation
    disp.executed_at = now
    ev.status = "disposed"

    await append_custody_event(
        session,
        key_manager,
        tenant_id=user.tenant_id,
        case_id=case_id,
        evidence_id=evidence_id,
        actor=user.subject,
        action="disposed",
        reason=body.reason,
        object_version=ev.object_version,
        digest=ev.sha256,
        extra={"storage_confirmation": confirmation, "requested_by": disp.requested_by},
    )
    await session.commit()
    return DispositionResponse(
        id=disp.id,
        evidence_id=disp.evidence_id,
        status=disp.status,
        reason=disp.reason,
        requested_by=disp.requested_by,
        approved_by=disp.approved_by,
        storage_confirmation=disp.storage_confirmation,
        request_id=req_id,
    )
