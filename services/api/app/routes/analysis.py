"""Phase 2-3 API routes: allowlisted analysis runs, artefacts, timeline, cited findings, review, and signed reports."""

from __future__ import annotations

import base64
import html
import json
import uuid
from datetime import datetime, timezone
from typing import Any, Literal

from fastapi import APIRouter, Depends, Query, Request, Response
from fastapi.responses import HTMLResponse, PlainTextResponse
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import CurrentUser, check_case_membership, get_current_user
from ..config import Settings, get_settings
from ..crypto import KeyManager, jcs_canonicalize, sha256_hex
from ..deps import get_key_manager, get_session
from ..errors import ProblemException, get_request_id
from ..idempotency import check_idempotency, compute_request_hash, require_idempotency_key, store_idempotency
from ..models import Artefact, AuditLog, Event, Evidence, Finding, FindingSource, Outbox, Report, Run
from ..report_exporters import build_forensic_docx, build_forensic_pdf

router = APIRouter(prefix="/api/v1/cases/{case_id}", tags=["analysis"])

ALLOWLISTED_METHODS = {
    "file.metadata",
    "windows.evtx",
    "windows.artefacts",
    "browser.sqlite",
    "cloud.audit",
    "network.pcap_email",
    "malware.static",
    "mobile_ot.import",
    "disk.tsk_fls",
    "disk.libewf_info",
    "memory.volatility3",
    "timeline.plaso",
    "host.dissect",
    "network.zeek",
    "network.tshark",
    "malware.yara",
    "malware.capa",
}

# Methods with executed automated or synthetic laboratory validation.
# Unvalidated/blocked adapters (e.g. memory.volatility3, timeline.plaso, host.dissect,
# disk.libewf_info, network.zeek, network.tshark, malware.capa) are disabled in production by default.
PRODUCTION_VALIDATED_METHODS: frozenset[str] = frozenset(
    {
        "file.metadata",
        "windows.evtx",
        "windows.artefacts",
        "browser.sqlite",
        "cloud.audit",
        "network.pcap_email",
        "malware.static",
        "malware.yara",
        "disk.tsk_fls",
        "mobile_ot.import",
    }
)


class RunCreateRequest(BaseModel):
    evidence_id: str
    method_id: str
    method_version: str = "1.0.0"
    parameters: dict[str, Any] = Field(default_factory=dict)


class FindingCreateRequest(BaseModel):
    claim: str = Field(min_length=1, max_length=4000)
    classification: Literal["observed_fact", "inference", "hypothesis", "unknown"]
    source_artefact_ids: list[str] = Field(min_length=1)
    rationale: str = Field(min_length=1, max_length=4000)
    competing_explanations: list[str] = Field(default_factory=list)


class FindingReviewRequest(BaseModel):
    decision: Literal["approved", "rejected"]
    reason: str = Field(min_length=1, max_length=2000)
    revision: int = Field(ge=1)


class ReportCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=250)
    finding_ids: list[str] = Field(min_length=1)
    template_version: str = "1.0"
    limitations: str = "Report reflects only approved findings linked to verified case artefacts."


@router.post("/runs", status_code=202)
async def queue_run(
    case_id: str,
    body: RunCreateRequest,
    request: Request,
    response: Response,
    user: CurrentUser = Depends(get_current_user),
    idempotency_key: str = Depends(require_idempotency_key),
    session: AsyncSession = Depends(get_session),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    """Queue an allowlisted forensic method against verified evidence (examiner or owner)."""
    req_id = get_request_id(request)
    await check_case_membership(session, user, case_id, allowed_roles={"examiner", "owner"})
    req_hash = compute_request_hash(body.model_dump(mode="json"))

    replay = await check_idempotency(
        session,
        tenant_id=user.tenant_id,
        case_id=case_id,
        actor=user.subject,
        operation="queue_run",
        idempotency_key=idempotency_key,
        request_hash=req_hash,
    )
    if replay is not None:
        status_code, cached = replay
        response.status_code = status_code
        return {**cached, "request_id": req_id}

    if body.method_id not in ALLOWLISTED_METHODS:
        raise ProblemException(422, "Unprocessable Entity", f"Method {body.method_id!r} is not allowlisted")

    if (
        settings.environment == "production"
        and body.method_id not in PRODUCTION_VALIDATED_METHODS
        and not settings.allow_unvalidated_methods_in_production
    ):
        raise ProblemException(
            403,
            "Forbidden",
            f"Method {body.method_id!r} is disabled by default in production pending forensic validation.",
            error_type="https://forensicnexus.org/errors/method-disabled-in-production",
        )

    ev = (
        await session.execute(
            select(Evidence).where(
                Evidence.id == body.evidence_id,
                Evidence.case_id == case_id,
                Evidence.tenant_id == user.tenant_id,
            )
        )
    ).scalar_one_or_none()
    if ev is None:
        raise ProblemException(404, "Not Found", f"Evidence {body.evidence_id} not found")
    if ev.status != "verified":
        raise ProblemException(409, "Conflict", f"Cannot analyze evidence in state {ev.status}; must be verified")

    run = Run(
        id=str(uuid.uuid4()),
        tenant_id=user.tenant_id,
        case_id=case_id,
        evidence_id=ev.id,
        method_id=body.method_id,
        method_version=body.method_version,
        idempotency_key=idempotency_key,
        status="queued",
        manifest={"parameters": body.parameters, "method_id": body.method_id, "method_version": body.method_version},
        created_by=user.subject,
    )
    session.add(run)
    await session.flush()

    session.add(
        Outbox(
            tenant_id=user.tenant_id,
            case_id=case_id,
            topic="analysis.run",
            idempotency_key=f"run:{run.id}",
            payload={"run_id": run.id, "case_id": case_id, "evidence_id": ev.id, "method_id": body.method_id},
        )
    )
    resp_body = {
        "id": run.id,
        "case_id": case_id,
        "evidence_id": ev.id,
        "method_id": run.method_id,
        "method_version": run.method_version,
        "status": run.status,
        "status_url": f"/api/v1/cases/{case_id}/runs/{run.id}",
        "request_id": req_id,
    }
    await store_idempotency(
        session,
        tenant_id=user.tenant_id,
        case_id=case_id,
        actor=user.subject,
        operation="queue_run",
        idempotency_key=idempotency_key,
        request_hash=req_hash,
        response_status=202,
        response_body=resp_body,
    )
    await session.commit()
    return resp_body


@router.get("/runs")
async def list_runs(
    case_id: str,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> list[dict[str, Any]]:
    await check_case_membership(session, user, case_id)
    rows = (
        await session.execute(
            select(Run).where(Run.case_id == case_id, Run.tenant_id == user.tenant_id).order_by(Run.created_at.desc())
        )
    ).scalars().all()
    return [
        {
            "id": r.id,
            "evidence_id": r.evidence_id,
            "method_id": r.method_id,
            "method_version": r.method_version,
            "status": r.status,
            "manifest": r.manifest,
            "created_by": r.created_by,
            "created_at": r.created_at.isoformat(),
            "completed_at": r.completed_at.isoformat() if r.completed_at else None,
        }
        for r in rows
    ]


@router.get("/runs/{run_id}")
async def get_run(
    case_id: str,
    run_id: str,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> dict[str, Any]:
    await check_case_membership(session, user, case_id)
    r = (
        await session.execute(
            select(Run).where(Run.id == run_id, Run.case_id == case_id, Run.tenant_id == user.tenant_id)
        )
    ).scalar_one_or_none()
    if r is None:
        raise ProblemException(404, "Not Found", f"Run {run_id} not found")
    return {
        "id": r.id,
        "evidence_id": r.evidence_id,
        "method_id": r.method_id,
        "method_version": r.method_version,
        "status": r.status,
        "manifest": r.manifest,
        "created_by": r.created_by,
        "created_at": r.created_at.isoformat(),
        "completed_at": r.completed_at.isoformat() if r.completed_at else None,
        "request_id": get_request_id(request),
    }


@router.get("/artefacts")
async def list_artefacts(
    case_id: str,
    limit: int = Query(default=100, ge=1, le=500),
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> list[dict[str, Any]]:
    await check_case_membership(session, user, case_id)
    rows = (
        await session.execute(
            select(Artefact)
            .where(Artefact.case_id == case_id, Artefact.tenant_id == user.tenant_id)
            .order_by(Artefact.created_at.desc())
            .limit(limit)
        )
    ).scalars().all()
    return [
        {
            "id": a.id,
            "run_id": a.run_id,
            "locator": a.locator,
            "payload": a.payload,
            "digest": a.digest,
            "created_at": a.created_at.isoformat(),
        }
        for a in rows
    ]


@router.get("/events")
async def query_timeline(
    case_id: str,
    event_type: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> list[dict[str, Any]]:
    """Query case timeline preserving original timestamp, nullable UTC, uncertainty, and artefact locator."""
    await check_case_membership(session, user, case_id)
    stmt = select(Event).where(Event.case_id == case_id, Event.tenant_id == user.tenant_id)
    if event_type:
        stmt = stmt.where(Event.event_type == event_type)
    stmt = stmt.order_by(Event.utc_time.asc()).limit(limit)
    rows = (await session.execute(stmt)).scalars().all()
    return [
        {
            "id": e.id,
            "artefact_id": e.artefact_id,
            "event_type": e.event_type,
            "original_time": e.original_time,
            "utc_time": e.utc_time.isoformat() if e.utc_time else None,
            "uncertainty": e.uncertainty,
        }
        for e in rows
    ]


@router.post("/findings", status_code=201)
async def create_finding(
    case_id: str,
    body: FindingCreateRequest,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
    idempotency_key: str = Depends(require_idempotency_key),
    session: AsyncSession = Depends(get_session),
) -> dict[str, Any]:
    """Draft a cited finding linked to verified case artefacts (examiner or owner)."""
    await check_case_membership(session, user, case_id, allowed_roles={"examiner", "owner"})
    # Verify all cited artefacts exist within THIS case (no cross-case citation)
    arts = list(
        (
            await session.execute(
                select(Artefact.id).where(
                    Artefact.case_id == case_id,
                    Artefact.tenant_id == user.tenant_id,
                    Artefact.id.in_(body.source_artefact_ids),
                )
            )
        )
        .scalars()
        .all()
    )
    if len(arts) != len(set(body.source_artefact_ids)):
        raise ProblemException(422, "Unprocessable Entity", "One or more cited artefact IDs do not belong to this case")

    finding = Finding(
        id=str(uuid.uuid4()),
        tenant_id=user.tenant_id,
        case_id=case_id,
        revision=1,
        author=user.subject,
        status="draft",
        body={
            "claim": body.claim,
            "classification": body.classification,
            "rationale": body.rationale,
            "competing_explanations": body.competing_explanations,
            "source_artefact_ids": sorted(set(body.source_artefact_ids)),
        },
    )
    session.add(finding)
    await session.flush()

    for aid in sorted(set(body.source_artefact_ids)):
        session.add(FindingSource(tenant_id=user.tenant_id, case_id=case_id, finding_id=finding.id, artefact_id=aid))

    await session.commit()
    return {
        "id": finding.id,
        "case_id": case_id,
        "revision": finding.revision,
        "author": finding.author,
        "reviewer": finding.reviewer,
        "status": finding.status,
        "body": finding.body,
        "request_id": get_request_id(request),
    }


@router.get("/findings")
async def list_findings(
    case_id: str,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> list[dict[str, Any]]:
    await check_case_membership(session, user, case_id)
    rows = (
        await session.execute(
            select(Finding).where(Finding.case_id == case_id, Finding.tenant_id == user.tenant_id).order_by(Finding.created_at.desc())
        )
    ).scalars().all()
    return [
        {
            "id": f.id,
            "revision": f.revision,
            "author": f.author,
            "reviewer": f.reviewer,
            "status": f.status,
            "body": f.body,
            "created_at": f.created_at.isoformat(),
            "reviewed_at": f.reviewed_at.isoformat() if f.reviewed_at else None,
        }
        for f in rows
    ]


@router.post("/findings/{finding_id}/review")
async def review_finding(
    case_id: str,
    finding_id: str,
    body: FindingReviewRequest,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
    idempotency_key: str = Depends(require_idempotency_key),
    session: AsyncSession = Depends(get_session),
) -> dict[str, Any]:
    """Independent peer review of a finding (FN-06: reviewer must be distinct from author)."""
    await check_case_membership(session, user, case_id, allowed_roles={"reviewer", "owner"})
    finding = (
        await session.execute(
            select(Finding).where(Finding.id == finding_id, Finding.case_id == case_id, Finding.tenant_id == user.tenant_id)
        )
    ).scalar_one_or_none()
    if finding is None:
        raise ProblemException(404, "Not Found", f"Finding {finding_id} not found")
    if finding.revision != body.revision:
        raise ProblemException(409, "Conflict", f"Finding revision mismatch: expected {finding.revision}")
    if finding.author == user.subject:
        raise ProblemException(409, "Conflict", "Separation of duties violation: author cannot review their own finding")

    finding.reviewer = user.subject
    finding.status = body.decision
    finding.reviewed_at = datetime.now(timezone.utc)
    finding.body = {**finding.body, "review_reason": body.reason}

    session.add(
        AuditLog(
            tenant_id=user.tenant_id,
            case_id=case_id,
            actor=user.subject,
            action=f"finding.{body.decision}",
            resource_type="finding",
            resource_id=finding.id,
            outcome="allowed",
            metadata_json={"revision": finding.revision, "reason": body.reason},
        )
    )
    await session.commit()
    return {
        "id": finding.id,
        "status": finding.status,
        "author": finding.author,
        "reviewer": finding.reviewer,
        "revision": finding.revision,
        "request_id": get_request_id(request),
    }


@router.post("/reports", status_code=201)
async def generate_report(
    case_id: str,
    body: ReportCreateRequest,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
    idempotency_key: str = Depends(require_idempotency_key),
    session: AsyncSession = Depends(get_session),
    key_manager: KeyManager = Depends(get_key_manager),
) -> dict[str, Any]:
    """Generate an Ed25519-signed forensic report from independently approved findings only (FN-07)."""
    await check_case_membership(session, user, case_id, allowed_roles={"owner"})
    findings = list(
        (
            await session.execute(
                select(Finding).where(
                    Finding.case_id == case_id,
                    Finding.tenant_id == user.tenant_id,
                    Finding.id.in_(body.finding_ids),
                )
            )
        )
        .scalars()
        .all()
    )
    if len(findings) != len(set(body.finding_ids)):
        raise ProblemException(422, "Unprocessable Entity", "One or more finding IDs not found in this case")
    unapproved = [f.id for f in findings if f.status != "approved" or not f.reviewer or f.reviewer == f.author]
    if unapproved:
        raise ProblemException(
            409,
            "Conflict",
            f"Reports may only include independently approved findings; unapproved: {unapproved}",
        )

    runs = list(
        (await session.execute(select(Run).where(Run.case_id == case_id, Run.tenant_id == user.tenant_id)))
        .scalars()
        .all()
    )
    report_content = {
        "title": body.title,
        "template_version": body.template_version,
        "case_id": case_id,
        "generated_by": user.subject,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "limitations": body.limitations,
        "methods_used": [
            {"run_id": r.id, "method_id": r.method_id, "method_version": r.method_version, "status": r.status}
            for r in runs
        ],
        "approved_findings": [
            {
                "id": f.id,
                "revision": f.revision,
                "author": f.author,
                "reviewer": f.reviewer,
                "reviewed_at": f.reviewed_at.isoformat() if f.reviewed_at else None,
                "body": f.body,
            }
            for f in findings
        ],
    }
    manifest_hash = sha256_hex(jcs_canonicalize(report_content))
    sig = key_manager.active_key.sign(manifest_hash)

    report = Report(
        id=str(uuid.uuid4()),
        tenant_id=user.tenant_id,
        case_id=case_id,
        template_version=body.template_version,
        title=body.title,
        created_by=user.subject,
        finding_ids=sorted(set(body.finding_ids)),
        content=report_content,
        manifest_hash=manifest_hash,
        signature=sig,
        key_id=key_manager.active_key.key_id,
    )
    session.add(report)
    await session.commit()
    return {
        "id": report.id,
        "title": report.title,
        "manifest_hash": report.manifest_hash,
        "signature_b64": base64.b64encode(report.signature).decode("ascii"),
        "key_id": report.key_id,
        "public_keys": key_manager.get_public_keys(),
        "content": report.content,
        "request_id": get_request_id(request),
    }


@router.get("/reports")
async def list_reports(
    case_id: str,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> list[dict[str, Any]]:
    await check_case_membership(session, user, case_id)
    rows = (
        await session.execute(
            select(Report).where(Report.case_id == case_id, Report.tenant_id == user.tenant_id).order_by(Report.created_at.desc())
        )
    ).scalars().all()
    return [
        {
            "id": r.id,
            "title": r.title,
            "template_version": r.template_version,
            "manifest_hash": r.manifest_hash,
            "signature_b64": base64.b64encode(r.signature).decode("ascii"),
            "key_id": r.key_id,
            "created_by": r.created_by,
            "created_at": r.created_at.isoformat(),
            "content": r.content,
        }
        for r in rows
    ]


@router.get("/reports/{report_id}/export")
async def export_signed_report(
    case_id: str,
    report_id: str,
    format: Literal["json", "markdown", "html", "pdf", "docx"] = Query(default="json"),
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
    key_manager: KeyManager = Depends(get_key_manager),
) -> Any:
    """Export a self-contained signed forensic report in JSON, Markdown, HTML, PDF, or DOCX (Task 12 & 16)."""
    await check_case_membership(session, user, case_id)
    r = (
        await session.execute(
            select(Report).where(Report.id == report_id, Report.case_id == case_id, Report.tenant_id == user.tenant_id)
        )
    ).scalar_one_or_none()
    if r is None:
        raise ProblemException(404, "Not Found", f"Report {report_id} not found")

    sig_b64 = base64.b64encode(r.signature).decode("ascii")
    pkg = {
        "id": r.id,
        "title": r.title,
        "template_version": r.template_version,
        "manifest_hash": r.manifest_hash,
        "signature_b64": sig_b64,
        "key_id": r.key_id,
        "public_keys": key_manager.get_public_keys(),
        "content": r.content,
        "verification_command": "python tools/verify_report.py --report exported_report.json",
    }
    if format == "json":
        return pkg

    findings = r.content.get("approved_findings", [])
    summary_lines = [
        f"ForensicNexus Signed Forensic Report: {r.title}",
        f"Case ID: {case_id}",
        f"Generated By: {r.created_by} at {r.created_at.isoformat()}",
        f"Canonical Manifest SHA-256: {r.manifest_hash}",
        f"Ed25519 Signing Key ID: {r.key_id}",
        f"Limitations: {r.content.get('limitations', '')}",
        "--- Independently Approved Findings ---",
        *[
            f"- {f.get('body', {}).get('claim', '')} (Author: {f.get('author')}, Reviewer: {f.get('reviewer')})"
            for f in findings
        ],
        f"Offline Verification: {pkg['verification_command']}",
    ]

    if format == "pdf":
        pdf_bytes = build_forensic_pdf(summary_lines)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="report-{r.id}.pdf"',
                "X-Report-Manifest-SHA256": r.manifest_hash,
                "X-Report-Document-SHA256": sha256_hex(pdf_bytes),
            },
        )

    if format == "docx":
        docx_bytes = build_forensic_docx(r.title, summary_lines)
        return Response(
            content=docx_bytes,
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            headers={
                "Content-Disposition": f'attachment; filename="report-{r.id}.docx"',
                "X-Report-Manifest-SHA256": r.manifest_hash,
                "X-Report-Document-SHA256": sha256_hex(docx_bytes),
            },
        )
    if format == "markdown":
        lines = [
            f"# Forensic Report: {r.title}",
            f"- **Case ID:** `{case_id}`",
            f"- **Generated By:** `{r.created_by}` at `{r.created_at.isoformat()}`",
            f"- **Manifest SHA-256:** `{r.manifest_hash}`",
            f"- **Ed25519 Key ID:** `{r.key_id}`",
            f"- **Limitations:** {r.content.get('limitations', '')}",
            "",
            "## Independently Approved Findings",
        ]
        for f in findings:
            lines.append(f"- **{f.get('body', {}).get('claim', '')}** (Author: `{f.get('author')}`, Reviewer: `{f.get('reviewer')}`)")
        lines.extend(["", "## Offline Verification", "```bash", pkg["verification_command"], "```"])
        return PlainTextResponse("\n".join(lines), media_type="text/markdown")

    # Safe escaped printable HTML (for browser Print-to-PDF)
    escaped_title = html.escape(r.title)
    rows_html = "".join(
        f"<tr><td>{html.escape(str(f.get('body', {}).get('claim', '')))}</td>"
        f"<td>{html.escape(str(f.get('author', '')))}</td>"
        f"<td>{html.escape(str(f.get('reviewer', '')))}</td></tr>"
        for f in findings
    )
    doc = (
        f"<!doctype html><html lang='en'><head><meta charset='utf-8'><title>{escaped_title}</title></head>"
        f"<body><h1>{escaped_title}</h1>"
        f"<p><strong>Case:</strong> {html.escape(case_id)} | <strong>Manifest SHA-256:</strong> <code>{html.escape(r.manifest_hash)}</code></p>"
        f"<p><strong>Limitations:</strong> {html.escape(str(r.content.get('limitations', '')))}</p>"
        f"<table border='1'><thead><tr><th>Approved Claim</th><th>Author</th><th>Independent Reviewer</th></tr></thead>"
        f"<tbody>{rows_html}</tbody></table>"
        f"<p><strong>Offline Verify:</strong> <code>{html.escape(pkg['verification_command'])}</code></p></body></html>"
    )
    return HTMLResponse(doc)
