"""Health, readiness, dev JWKS (dev/test only), and method register endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import parse_dev_jwks_json
from ..config import Settings, get_settings
from ..deps import get_session
from ..errors import ProblemException
from ..models import MethodRegister
from ..schemas import MethodRegisterResponse

router = APIRouter()


@router.get("/healthz", tags=["system"])
async def healthz() -> dict[str, str]:
    """Liveness probe."""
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
