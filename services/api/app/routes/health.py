"""Health, readiness, dev JWKS (dev/test only), method register, and truthful security posture endpoints."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Literal

import httpx
from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import CurrentUser, get_current_user, parse_dev_jwks_json
from ..config import Settings, get_settings
from ..deps import get_session
from ..errors import ProblemException
from ..models import MethodRegister
from ..schemas import MethodRegisterResponse

router = APIRouter()

VerificationState = Literal[
    "VERIFIED",
    "CONFIGURED",
    "DEGRADED",
    "UNVERIFIED",
    "UNAVAILABLE",
    "BLOCKED",
    "FAILED",
    "UNKNOWN",
    "STALE",
]


class SecurityControlStatus(BaseModel):
    id: str
    label: str
    status: VerificationState
    verification_source: str
    verified_at: str
    environment: str
    summary: str
    limitations: str


class SecurityPostureResponse(BaseModel):
    environment: str
    auth_mode: str
    database_engine: Literal["postgresql", "sqlite", "other"]
    evidence_storage_backend: str
    active_signing_key_id: str | None
    cloud_ai_enabled: bool
    ai_mode: str
    verified_at: str
    controls: list[SecurityControlStatus]


@router.get("/healthz", tags=["system"])
async def healthz() -> dict[str, str]:
    """Public liveness probe (no sensitive telemetry)."""
    return {"status": "ok"}


@router.get("/readyz", tags=["system"])
async def readyz(session: AsyncSession = Depends(get_session)) -> dict[str, str]:
    """Readiness probe verifying database connectivity."""
    try:
        await session.execute(text("SELECT 1"))
    except Exception as exc:
        raise ProblemException(503, "Service Unavailable", "Database not ready") from exc
    return {"status": "ready"}


@router.get("/.well-known/jwks.json", tags=["system"])
async def dev_jwks(settings: Settings = Depends(get_settings)) -> dict[str, object]:
    """Serve local dev JWKS only when auth_mode=dev_local_jwks."""
    if settings.auth_mode != "dev_local_jwks":
        raise ProblemException(404, "Not Found", "JWKS endpoint disabled in OIDC mode")
    import json

    return json.loads(parse_dev_jwks_json())


@router.get(
    "/api/v1/system/security-posture",
    response_model=SecurityPostureResponse,
    tags=["system"],
)
async def get_security_posture(
    request: Request,
    _user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
    settings: Settings = Depends(get_settings),
) -> SecurityPostureResponse:
    """
    Return truthful, sanitised runtime security telemetry for authenticated callers.
    Explicitly distinguishes live runtime verification from static configuration and
    never reports PostgreSQL RLS as active when running on SQLite.
    """
    now_iso = datetime.now(timezone.utc).isoformat()
    env = settings.environment
    controls: list[SecurityControlStatus] = []

    db_url_lower = settings.database_url.lower()
    if db_url_lower.startswith("postgresql"):
        db_engine: Literal["postgresql", "sqlite", "other"] = "postgresql"
    elif db_url_lower.startswith("sqlite"):
        db_engine = "sqlite"
    else:
        db_engine = "other"

    # 1. Database Connectivity & RLS Runtime Inspection
    db_connected = False
    try:
        await session.execute(text("SELECT 1"))
        db_connected = True
    except Exception:
        db_connected = False

    controls.append(
        SecurityControlStatus(
            id="database_connectivity",
            label="Database Connectivity",
            status="VERIFIED" if db_connected else "FAILED",
            verification_source="runtime_query",
            verified_at=now_iso,
            environment=env,
            summary=f"Connected to {db_engine} database." if db_connected else f"Failed to query {db_engine} database.",
            limitations="Connectivity check verifies SELECT 1 only.",
        )
    )

    if db_engine == "postgresql" and db_connected:
        try:
            rls_row = (
                await session.execute(
                    text(
                        "SELECT count(*) FROM pg_class "
                        "WHERE relrowsecurity = true AND relforcerowsecurity = true"
                    )
                )
            ).scalar_one()
            bypass_row = (
                await session.execute(
                    text("SELECT rolbypassrls FROM pg_roles WHERE rolname = current_user")
                )
            ).scalar_one_or_none()
            forced_count = int(rls_row or 0)
            has_bypass = bool(bypass_row)
            if forced_count >= 10 and not has_bypass:
                rls_state: VerificationState = "VERIFIED"
                rls_summary = f"PostgreSQL FORCE ROW LEVEL SECURITY verified on {forced_count} tables; current role has BYPASSRLS=false."
            elif has_bypass:
                rls_state = "DEGRADED"
                rls_summary = f"PostgreSQL FORCE RLS on {forced_count} tables, but current DB role has BYPASSRLS=true."
            else:
                rls_state = "DEGRADED"
                rls_summary = f"PostgreSQL FORCE RLS detected on only {forced_count} tables (expected >= 10)."
            controls.append(
                SecurityControlStatus(
                    id="database_rls",
                    label="PostgreSQL FORCE RLS",
                    status=rls_state,
                    verification_source="runtime_pg_catalog",
                    verified_at=now_iso,
                    environment=env,
                    summary=rls_summary,
                    limitations="Inspects pg_class and pg_roles for the active connection.",
                )
            )
        except Exception:
            controls.append(
                SecurityControlStatus(
                    id="database_rls",
                    label="PostgreSQL FORCE RLS",
                    status="UNKNOWN",
                    verification_source="runtime_pg_catalog",
                    verified_at=now_iso,
                    environment=env,
                    summary="Unable to inspect pg_class / pg_roles for RLS verification.",
                    limitations="Database role may lack catalog visibility.",
                )
            )
    else:
        controls.append(
            SecurityControlStatus(
                id="database_rls",
                label="Row-Level Security (RLS)",
                status="UNAVAILABLE",
                verification_source="runtime_engine_check",
                verified_at=now_iso,
                environment=env,
                summary=f"Database engine is '{db_engine}'; PostgreSQL FORCE ROW LEVEL SECURITY is NOT active.",
                limitations="Development SQLite relies on application-layer tenant/case WHERE filters only. Use PostgreSQL 16 for database-enforced RLS.",
            )
        )

    # 2. Evidence Storage & Object Lock
    if settings.vault_backend == "s3":
        controls.append(
            SecurityControlStatus(
                id="evidence_storage",
                label="Immutable Object Storage",
                status="CONFIGURED" if settings.s3_endpoint else "DEGRADED",
                verification_source="runtime_config",
                verified_at=now_iso,
                environment=env,
                summary="S3-compatible object storage backend configured (bucket versioning & Object Lock expected).",
                limitations="Compliance-mode WORM deletion blocking is verified via tools/provision_s3_object_lock.py and test_minio_object_lock.py, not mutated on read probes.",
            )
        )
    else:
        controls.append(
            SecurityControlStatus(
                id="evidence_storage",
                label="Evidence Storage Backend",
                status="UNVERIFIED",
                verification_source="runtime_config",
                verified_at=now_iso,
                environment=env,
                summary="LocalDevVault (local_worm filesystem 0444 mode) active — NOT compliance-mode WORM object storage.",
                limitations="Local filesystem storage is suitable for development/lab only; production requires S3/MinIO Object Lock in Compliance Mode.",
            )
        )

    # 3. Custody Signing (safe metadata only — never expose private keys)
    key_mgr: Any = getattr(request.app.state, "key_manager", None)
    active_key_id: str | None = key_mgr.active_key.key_id if key_mgr is not None else None
    external_key_configured = bool(settings.custody_signing_private_key_b64)
    controls.append(
        SecurityControlStatus(
            id="custody_signing",
            label="Custody Ledger Signing (Ed25519)",
            status="VERIFIED" if active_key_id else "FAILED",
            verification_source="runtime_key_manager",
            verified_at=now_iso,
            environment=env,
            summary=(
                f"Ed25519 signing key '{active_key_id}' loaded ({'configured key' if external_key_configured else 'ephemeral dev key'})."
                if active_key_id
                else "No active Ed25519 custody signing key loaded."
            ),
            limitations="Ephemeral keys reset on restart in development; production requires KMS/HSM-backed persistent key material.",
        )
    )

    # 4. AI Egress Policy & Local Ollama Availability
    controls.append(
        SecurityControlStatus(
            id="cloud_ai_egress",
            label="Cloud AI Egress Policy",
            status="CONFIGURED" if not settings.cloud_ai_enabled else "UNVERIFIED",
            verification_source="runtime_config",
            verified_at=now_iso,
            environment=env,
            summary=(
                f"Application-level cloud AI disabled (CLOUD_AI_ENABLED=false, ai_mode={settings.ai_mode})."
                if not settings.cloud_ai_enabled
                else f"Cloud AI flag enabled (CLOUD_AI_ENABLED=true, ai_mode={settings.ai_mode}); per-case owner approval still required."
            ),
            limitations="Application configuration does not by itself prove host-level outbound firewall blocking.",
        )
    )

    if not settings.ollama_base_url:
        ollama_state: VerificationState = "UNAVAILABLE"
        ollama_summary = "No local Ollama endpoint configured (OLLAMA_BASE_URL unset); AI route uses extractive fallback only."
    else:
        try:
            async with httpx.AsyncClient(timeout=1.5) as client:
                r = await client.get(f"{settings.ollama_base_url.rstrip('/')}/api/tags")
                if r.status_code == 200:
                    ollama_state = "VERIFIED"
                    ollama_summary = f"Local Ollama daemon reachable (configured model: {settings.ollama_model})."
                else:
                    ollama_state = "DEGRADED"
                    ollama_summary = f"Local Ollama daemon responded with HTTP {r.status_code}."
        except Exception:
            ollama_state = "UNAVAILABLE"
            ollama_summary = "Configured local Ollama daemon is unreachable."

    controls.append(
        SecurityControlStatus(
            id="local_ollama",
            label="Local AI Inference (Ollama)",
            status=ollama_state,
            verification_source="runtime_probe" if settings.ollama_base_url else "runtime_config",
            verified_at=now_iso,
            environment=env,
            summary=ollama_summary,
            limitations="AI outputs are always draft_unverified and require independent human verification.",
        )
    )

    # 5. Worker Sandbox Isolation (honestly labelled as config/CI-verified, not API-probed)
    controls.append(
        SecurityControlStatus(
            id="worker_sandbox",
            label="Forensic Worker Sandbox",
            status="CONFIGURED",
            verification_source="architecture_config",
            verified_at=now_iso,
            environment=env,
            summary="Allowlisted shell=False adapters configured; container --network=none isolation verified in Linux CI.",
            limitations="API process cannot directly verify remote worker container namespaces at runtime.",
        )
    )

    # 6. Audit Subsystem
    try:
        await session.execute(text("SELECT 1 FROM audit_logs LIMIT 1"))
        audit_state: VerificationState = "VERIFIED"
        audit_summary = "Audit log table reachable for append-only governance recording."
    except Exception:
        audit_state = "DEGRADED"
        audit_summary = "Audit log table could not be queried."

    controls.append(
        SecurityControlStatus(
            id="audit_subsystem",
            label="Audit Subsystem",
            status=audit_state,
            verification_source="runtime_query",
            verified_at=now_iso,
            environment=env,
            summary=audit_summary,
            limitations="Database-level append-only triggers require PostgreSQL migrations (002_rls_and_governance.sql).",
        )
    )

    return SecurityPostureResponse(
        environment=env,
        auth_mode=settings.auth_mode,
        database_engine=db_engine,
        evidence_storage_backend=settings.vault_backend,
        active_signing_key_id=active_key_id,
        cloud_ai_enabled=settings.cloud_ai_enabled,
        ai_mode=settings.ai_mode,
        verified_at=now_iso,
        controls=controls,
    )


@router.get("/api/v1/methods", response_model=list[MethodRegisterResponse], tags=["methods"])
async def list_methods(session: AsyncSession = Depends(get_session)) -> list[MethodRegisterResponse]:
    """Return the forensic method validation register with real host availability."""
    rows = (await session.execute(select(MethodRegister))).scalars().all()
    if not rows:
        import sys
        from pathlib import Path

        worker_dir = Path(__file__).resolve().parents[3] / "worker"
        if str(worker_dir) not in sys.path:
            sys.path.insert(0, str(worker_dir))
        from adapters.registry import list_method_catalog

        return [MethodRegisterResponse(**item) for item in list_method_catalog()]
    return [
        MethodRegisterResponse(
            method_id=r.method_id,
            method_version=r.method_version,
            tool_name=r.tool_name,
            tool_version=r.tool_version,
            supported_formats=r.supported_formats,
            limitations=r.limitations,
            validation_status=r.validation_status,
            reviewer=r.reviewer,
            approved_at=r.approved_at,
        )
        for r in rows
    ]
