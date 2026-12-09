"""Phase 4 Entity Graph projection route with artefact provenance."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import CurrentUser, check_case_membership, get_current_user
from ..deps import get_session
from ..errors import get_request_id
from ..models import EntityEdge, EntityNode

router = APIRouter(prefix="/api/v1/cases/{case_id}/graph", tags=["graph"])


@router.get("")
async def get_case_graph(
    case_id: str,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> dict[str, Any]:
    """Return case-scoped entity nodes and provenance-cited edges (rebuilt from verified artefacts)."""
    await check_case_membership(session, user, case_id)
    nodes = (
        await session.execute(
            select(EntityNode).where(EntityNode.case_id == case_id, EntityNode.tenant_id == user.tenant_id)
        )
    ).scalars().all()
    edges = (
        await session.execute(
            select(EntityEdge).where(EntityEdge.case_id == case_id, EntityEdge.tenant_id == user.tenant_id)
        )
    ).scalars().all()
    node_map = {n.id: n for n in nodes}
    return {
        "case_id": case_id,
        "nodes": [
            {"id": n.id, "entity_type": n.entity_type, "label": n.label, "attributes": n.attributes}
            for n in nodes
        ],
        "edges": [
            {
                "id": e.id,
                "source_node_id": e.source_node_id,
                "source_label": node_map[e.source_node_id].label if e.source_node_id in node_map else e.source_node_id,
                "relation": e.relation,
                "target_node_id": e.target_node_id,
                "target_label": node_map[e.target_node_id].label if e.target_node_id in node_map else e.target_node_id,
                "artefact_id": e.artefact_id,
                "assertion_type": e.assertion_type,
                "confidence": float(e.confidence),
            }
            for e in edges
        ],
        "request_id": get_request_id(request),
    }
