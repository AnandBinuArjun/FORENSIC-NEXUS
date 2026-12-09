"""Explicit 501 Not Implemented stubs for Phase 2-4 endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import CurrentUser, check_case_membership, get_current_user
from ..deps import get_session
from ..errors import ProblemException
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(prefix="/api/v1/cases/{case_id}", tags=["roadmap-deferred"])


@router.post("/runs")
@router.get("/runs/{run_id}")
@router.get("/events")
@router.post("/findings")
@router.post("/findings/{finding_id}/review")
@router.post("/reports")
async def phase2_not_implemented(
    case_id: str,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> None:
    await check_case_membership(session, user, case_id)
    raise ProblemException(
        501,
        "Not Implemented",
        "Forensic analysis runs, timeline, findings, and reports are scheduled for Phase 2.",
    )


@router.post("/ai/query")
async def phase4_ai_not_implemented(
    case_id: str,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> None:
    await check_case_membership(session, user, case_id)
    raise ProblemException(
        501,
        "Not Implemented",
        "Local-first AI assistant is disabled by default and scheduled for Phase 4.",
    )
