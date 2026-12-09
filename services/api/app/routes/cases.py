"""Case management, membership RBAC, and audit log endpoints."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import CurrentUser, check_case_membership, get_current_user
from ..db import set_rls_context
from ..deps import get_session
from ..errors import ProblemException, get_request_id
from ..idempotency import check_idempotency, compute_request_hash, require_idempotency_key, store_idempotency
from ..models import AuditLog, Case, Membership, Tenant
from ..schemas import (
    AuditLogResponse,
    CaseCreateRequest,
    CaseResponse,
    MembershipCreateRequest,
    MembershipResponse,
)

router = APIRouter(prefix="/api/v1/cases", tags=["cases"])


@router.post("", response_model=CaseResponse, status_code=201)
async def create_case(
    body: CaseCreateRequest,
    request: Request,
    response: Response,
    user: CurrentUser = Depends(get_current_user),
    idempotency_key: str = Depends(require_idempotency_key),
    session: AsyncSession = Depends(get_session),
) -> CaseResponse | Response:
    """Create a new case and assign the caller as owner."""
    req_id = get_request_id(request)
    await set_rls_context(session, subject=user.subject, tenant_id=user.tenant_id)
    req_hash = compute_request_hash(body.model_dump(mode="json"))

    replay = await check_idempotency(
        session,
        tenant_id=user.tenant_id,
        case_id=None,
        actor=user.subject,
        operation="create_case",
        idempotency_key=idempotency_key,
        request_hash=req_hash,
    )
    if replay is not None:
        status_code, cached_body = replay
        response.status_code = status_code
        return CaseResponse(**{**cached_body, "request_id": req_id})

    # Ensure tenant exists (idempotent bootstrap for local/dev)
    tenant = (await session.execute(select(Tenant).where(Tenant.id == user.tenant_id))).scalar_one_or_none()
    if tenant is None:
        session.add(Tenant(id=user.tenant_id, name="Default Tenant"))
        await session.flush()

    case = Case(
        id=str(uuid.uuid4()),
        tenant_id=user.tenant_id,
        title=body.title,
        authority=body.authority,
        scope=body.scope,
        retention_days=body.retention_days,
        status="open",
        created_by=user.subject,
    )
    session.add(case)
    await session.flush()

    session.add(
        Membership(
            tenant_id=user.tenant_id,
            case_id=case.id,
            subject=user.subject,
            role="owner",
            granted_by=user.subject,
        )
    )
    session.add(
        AuditLog(
            tenant_id=user.tenant_id,
            case_id=case.id,
            actor=user.subject,
            action="case.create",
            resource_type="case",
            resource_id=case.id,
            outcome="allowed",
            metadata_json={"title": case.title},
        )
    )

    resp_obj = CaseResponse(
        id=case.id,
        tenant_id=case.tenant_id,
        title=case.title,
        authority=case.authority,
        scope=case.scope,
        retention_days=case.retention_days,
        status=case.status,
        created_by=case.created_by,
        created_at=case.created_at,
        request_id=req_id,
    )
    await store_idempotency(
        session,
        tenant_id=user.tenant_id,
        case_id=None,
        actor=user.subject,
        operation="create_case",
        idempotency_key=idempotency_key,
        request_hash=req_hash,
        response_status=201,
        response_body=resp_obj.model_dump(mode="json"),
    )
    await session.commit()
    return resp_obj


@router.get("", response_model=list[CaseResponse])
async def list_cases(
    request: Request,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> list[CaseResponse]:
    """List only cases where the authenticated user holds a membership."""
    req_id = get_request_id(request)
    await set_rls_context(session, subject=user.subject, tenant_id=user.tenant_id)
    stmt = (
        select(Case)
        .join(Membership, Membership.case_id == Case.id)
        .where(
            Case.tenant_id == user.tenant_id,
            Membership.subject == user.subject,
        )
        .distinct()
        .order_by(Case.created_at.desc())
    )
    cases = (await session.execute(stmt)).scalars().all()
    return [
        CaseResponse(
            id=c.id,
            tenant_id=c.tenant_id,
            title=c.title,
            authority=c.authority,
            scope=c.scope,
            retention_days=c.retention_days,
            status=c.status,
            created_by=c.created_by,
            created_at=c.created_at,
            request_id=req_id,
        )
        for c in cases
    ]


@router.get("/{case_id}", response_model=CaseResponse)
async def get_case(
    case_id: str,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> CaseResponse:
    """Get case overview if caller is a member (404 otherwise)."""
    req_id = get_request_id(request)
    await check_case_membership(session, user, case_id)
    case = (
        await session.execute(select(Case).where(Case.id == case_id, Case.tenant_id == user.tenant_id))
    ).scalar_one_or_none()
    if case is None:
        raise ProblemException(404, "Not Found", f"Case {case_id} not found")
    return CaseResponse(
        id=case.id,
        tenant_id=case.tenant_id,
        title=case.title,
        authority=case.authority,
        scope=case.scope,
        retention_days=case.retention_days,
        status=case.status,
        created_by=case.created_by,
        created_at=case.created_at,
        request_id=req_id,
    )


@router.post("/{case_id}/memberships", response_model=MembershipResponse, status_code=201)
async def add_membership(
    case_id: str,
    body: MembershipCreateRequest,
    response: Response,
    user: CurrentUser = Depends(get_current_user),
    idempotency_key: str = Depends(require_idempotency_key),
    session: AsyncSession = Depends(get_session),
) -> MembershipResponse:
    """Grant a case role to a subject (owner only)."""
    await check_case_membership(session, user, case_id, allowed_roles={"owner"})
    req_hash = compute_request_hash(body.model_dump(mode="json"))
    replay = await check_idempotency(
        session,
        tenant_id=user.tenant_id,
        case_id=case_id,
        actor=user.subject,
        operation="add_membership",
        idempotency_key=idempotency_key,
        request_hash=req_hash,
    )
    if replay is not None:
        status_code, cached_body = replay
        response.status_code = status_code
        return MembershipResponse(**cached_body)

    existing = (
        await session.execute(
            select(Membership).where(
                Membership.case_id == case_id,
                Membership.subject == body.subject,
                Membership.role == body.role,
            )
        )
    ).scalar_one_or_none()
    if existing is None:
        existing = Membership(
            tenant_id=user.tenant_id,
            case_id=case_id,
            subject=body.subject,
            role=body.role,
            granted_by=user.subject,
        )
        session.add(existing)
        await session.flush()

    session.add(
        AuditLog(
            tenant_id=user.tenant_id,
            case_id=case_id,
            actor=user.subject,
            action="membership.grant",
            resource_type="membership",
            resource_id=f"{body.subject}:{body.role}",
            outcome="allowed",
            metadata_json={"subject": body.subject, "role": body.role},
        )
    )
    resp_obj = MembershipResponse(
        tenant_id=existing.tenant_id,
        case_id=existing.case_id,
        subject=existing.subject,
        role=existing.role,  # type: ignore[arg-type]
        granted_by=existing.granted_by,
        created_at=existing.created_at,
    )
    await store_idempotency(
        session,
        tenant_id=user.tenant_id,
        case_id=case_id,
        actor=user.subject,
        operation="add_membership",
        idempotency_key=idempotency_key,
        request_hash=req_hash,
        response_status=201,
        response_body=resp_obj.model_dump(mode="json"),
    )
    await session.commit()
    return resp_obj


@router.get("/{case_id}/memberships", response_model=list[MembershipResponse])
async def list_memberships(
    case_id: str,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> list[MembershipResponse]:
    """List case memberships (case members only)."""
    await check_case_membership(session, user, case_id)
    rows = (
        await session.execute(
            select(Membership).where(Membership.case_id == case_id, Membership.tenant_id == user.tenant_id)
        )
    ).scalars().all()
    return [
        MembershipResponse(
            tenant_id=r.tenant_id,
            case_id=r.case_id,
            subject=r.subject,
            role=r.role,  # type: ignore[arg-type]
            granted_by=r.granted_by,
            created_at=r.created_at,
        )
        for r in rows
    ]


@router.get("/{case_id}/audit", response_model=list[AuditLogResponse])
async def list_audit_logs(
    case_id: str,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> list[AuditLogResponse]:
    """Read case audit history without raw evidence (auditor or owner)."""
    await check_case_membership(session, user, case_id, allowed_roles={"auditor", "owner"})
    rows = (
        await session.execute(
            select(AuditLog)
            .where(AuditLog.case_id == case_id, AuditLog.tenant_id == user.tenant_id)
            .order_by(AuditLog.created_at.desc())
        )
    ).scalars().all()
    return [
        AuditLogResponse(
            id=r.id,
            actor=r.actor,
            action=r.action,
            resource_type=r.resource_type,
            resource_id=r.resource_id,
            outcome=r.outcome,
            metadata=r.metadata_json,
            created_at=r.created_at,
        )
        for r in rows
    ]
