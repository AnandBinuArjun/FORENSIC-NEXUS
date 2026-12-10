"""ForensicNexus isolated worker: outbox processor, custody checkpointing, and upload reconciliation."""

from __future__ import annotations

import asyncio
import logging
import sys
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

# Allow importing shared crypto/models/vault from services/api
API_DIR = Path(__file__).resolve().parents[1] / "api"
if str(API_DIR) not in sys.path:
    sys.path.insert(0, str(API_DIR))

from app.config import Settings, get_settings  # noqa: E402
from app.crypto import KeyManager, jcs_canonicalize, sha256_hex  # noqa: E402
from app.custody import verify_custody_chain, write_checkpoint_to_store  # noqa: E402
from app.db import create_engine, create_session_factory, init_dev_tables, set_rls_context  # noqa: E402
from app.models import (  # noqa: E402
    Artefact,
    AuditLog,
    CustodyCheckpoint,
    CustodyEvent,
    EntityEdge,
    EntityNode,
    Event,
    Evidence,
    Outbox,
    Run,
)
from app.vault import LocalWormVault  # noqa: E402
from adapters.registry import get_adapter  # noqa: E402
from sandbox_runner import execute_adapter_isolated  # noqa: E402

logger = logging.getLogger("forensicnexus.worker")
MAX_ATTEMPTS = 3


async def process_outbox_batch(
    session_factory: async_sessionmaker[AsyncSession],
    vault: LocalWormVault,
    key_manager: KeyManager,
    checkpoint_dir: Path,
    *,
    batch_size: int = 20,
) -> int:
    """Process pending transactional outbox items idempotently. Returns count processed."""
    processed = 0
    async with session_factory() as session:
        await set_rls_context(session, service_role="worker")
        stmt = (
            select(Outbox)
            .where(Outbox.published_at.is_(None), Outbox.dead_lettered_at.is_(None))
            .order_by(Outbox.created_at.asc())
            .limit(batch_size)
        )
        if session.bind is not None and session.bind.dialect.name == "postgresql":
            stmt = stmt.with_for_update(skip_locked=True)
        items = list((await session.execute(stmt)).scalars().all())

        for item in items:
            try:
                if item.topic == "custody.checkpoint":
                    await _handle_checkpoint(session, vault, key_manager, checkpoint_dir, item)
                elif item.topic == "analysis.run":
                    await _handle_analysis_run(session, vault, key_manager, item)
                item.published_at = datetime.now(timezone.utc)
                processed += 1
            except Exception as exc:
                item.attempts += 1
                item.last_error = str(exc)
                if item.attempts >= MAX_ATTEMPTS:
                    item.dead_lettered_at = datetime.now(timezone.utc)
                logger.warning("Outbox item %s failed (attempt %d): %s", item.id, item.attempts, exc)
        await session.commit()
    return processed


async def _handle_checkpoint(
    session: AsyncSession,
    vault: LocalWormVault,
    key_manager: KeyManager,
    checkpoint_dir: Path,
    item: Outbox,
) -> None:
    evidence_id = str(item.payload["evidence_id"])
    seq = int(item.payload["seq"])

    # Idempotency: skip if checkpoint for this (evidence_id, seq) already exists
    existing = (
        await session.execute(
            select(CustodyCheckpoint).where(
                CustodyCheckpoint.evidence_id == evidence_id,
                CustodyCheckpoint.last_seq == seq,
            )
        )
    ).scalar_one_or_none()
    if existing is not None:
        return

    ev = (await session.execute(select(Evidence).where(Evidence.id == evidence_id))).scalar_one_or_none()
    if ev is None:
        raise RuntimeError(f"Evidence {evidence_id} not found for checkpoint")

    # Re-verify vault object integrity if verified
    if ev.status == "verified" and ev.object_key and ev.object_version:
        actual_sha, actual_size = await vault.compute_vault_digest(ev.object_key, ev.object_version)
        if actual_sha != ev.sha256 or actual_size != ev.size_bytes:
            raise RuntimeError(f"Vault integrity mismatch for evidence {evidence_id}")

    events = list(
        (
            await session.execute(
                select(CustodyEvent)
                .where(CustodyEvent.evidence_id == evidence_id, CustodyEvent.seq <= seq)
                .order_by(CustodyEvent.seq.asc())
            )
        )
        .scalars()
        .all()
    )
    if not events or not verify_custody_chain(events, key_manager.get_public_keys()):
        raise RuntimeError(f"Custody chain verification failed for evidence {evidence_id}")

    head = events[-1]
    cp_id = str(uuid.uuid4())
    cp_payload = {
        "checkpoint_id": cp_id,
        "tenant_id": ev.tenant_id,
        "case_id": ev.case_id,
        "evidence_id": evidence_id,
        "last_seq": head.seq,
        "head_event_hash": head.event_hash,
    }
    cp_hash = sha256_hex(jcs_canonicalize(cp_payload))
    signing_key = key_manager.active_key
    sig = signing_key.sign(cp_hash)

    cp = CustodyCheckpoint(
        id=cp_id,
        tenant_id=ev.tenant_id,
        case_id=ev.case_id,
        evidence_id=evidence_id,
        last_seq=head.seq,
        head_event_hash=head.event_hash,
        checkpoint_hash=cp_hash,
        signature=sig,
        key_id=signing_key.key_id,
        external_ref="",
        created_at=datetime.now(timezone.utc),
    )
    cp.external_ref = write_checkpoint_to_store(checkpoint_dir, cp)
    session.add(cp)


async def _handle_analysis_run(
    session: AsyncSession,
    vault: LocalWormVault,
    key_manager: KeyManager,
    item: Outbox,
) -> None:
    """Execute an allowlisted forensic adapter against verified immutable evidence."""
    from app.custody import append_custody_event

    run_id = str(item.payload["run_id"])
    run = (await session.execute(select(Run).where(Run.id == run_id))).scalar_one_or_none()
    if run is None:
        raise RuntimeError(f"Run {run_id} not found")
    if run.status in ("completed", "partial", "failed"):
        return  # idempotent skip

    ev = (await session.execute(select(Evidence).where(Evidence.id == run.evidence_id))).scalar_one_or_none()
    if ev is None or ev.status != "verified" or not ev.object_key or not ev.object_version:
        run.status = "failed"
        run.manifest = {**run.manifest, "error": "Evidence not in verified state"}
        run.completed_at = datetime.now(timezone.utc)
        return

    # Re-verify vault object digest before analysis (ARCHITECTURE.md)
    actual_sha, actual_size = await vault.compute_vault_digest(ev.object_key, ev.object_version)
    if actual_sha != ev.sha256 or actual_size != ev.size_bytes:
        ev.status = "quarantined"
        run.status = "failed"
        run.manifest = {**run.manifest, "error": "Evidence vault hash mismatch detected prior to analysis"}
        run.completed_at = datetime.now(timezone.utc)
        return

    adapter = get_adapter(run.method_id)
    if adapter is None:
        run.status = "failed"
        run.manifest = {**run.manifest, "error": f"Method {run.method_id!r} is not allowlisted"}
        run.completed_at = datetime.now(timezone.utc)
        return

    started_at = datetime.now(timezone.utc)
    run.status = "running"
    evidence_path = vault._resolve_under(vault.vault_dir, ev.object_key)
    result, sandbox_mode = execute_adapter_isolated(
        method_id=run.method_id,
        evidence_path=evidence_path,
        expected_sha256=actual_sha,
        parameters=run.manifest.get("parameters", {}),
    )
    ended_at = datetime.now(timezone.utc)

    artefact_ids: list[str] = []
    for ext_art in result.artefacts:
        art = Artefact(
            id=str(uuid.uuid4()),
            tenant_id=run.tenant_id,
            case_id=run.case_id,
            run_id=run.id,
            locator=ext_art.locator,
            payload=ext_art.payload,
            digest=ext_art.digest,
        )
        session.add(art)
        artefact_ids.append(art.id)
    await session.flush()

    for ext_ev in result.events:
        if 0 <= ext_ev.artefact_index < len(artefact_ids):
            session.add(
                Event(
                    id=str(uuid.uuid4()),
                    tenant_id=run.tenant_id,
                    case_id=run.case_id,
                    artefact_id=artefact_ids[ext_ev.artefact_index],
                    original_time=ext_ev.timestamp.original_time,
                    utc_time=ext_ev.timestamp.utc_time,
                    uncertainty=ext_ev.timestamp.uncertainty,
                    event_type=ext_ev.event_type,
                )
            )

    # Upsert entity graph nodes & edges with artefact provenance
    node_cache: dict[tuple[str, str], str] = {}

    async def _get_or_create_node(etype: str, label: str) -> str:
        key = (etype, label)
        if key in node_cache:
            return node_cache[key]
        existing = (
            await session.execute(
                select(EntityNode).where(
                    EntityNode.tenant_id == run.tenant_id,
                    EntityNode.case_id == run.case_id,
                    EntityNode.entity_type == etype,
                    EntityNode.label == label,
                )
            )
        ).scalar_one_or_none()
        if existing is not None:
            node_cache[key] = existing.id
            return existing.id
        node = EntityNode(
            id=str(uuid.uuid4()),
            tenant_id=run.tenant_id,
            case_id=run.case_id,
            entity_type=etype,
            label=label,
        )
        session.add(node)
        await session.flush()
        node_cache[key] = node.id
        return node.id

    for ext_edge in result.edges:
        if 0 <= ext_edge.artefact_index < len(artefact_ids):
            src_id = await _get_or_create_node(ext_edge.source_type, ext_edge.source_label)
            dst_id = await _get_or_create_node(ext_edge.target_type, ext_edge.target_label)
            session.add(
                EntityEdge(
                    id=str(uuid.uuid4()),
                    tenant_id=run.tenant_id,
                    case_id=run.case_id,
                    source_node_id=src_id,
                    target_node_id=dst_id,
                    relation=ext_edge.relation,
                    artefact_id=artefact_ids[ext_edge.artefact_index],
                    assertion_type=ext_edge.assertion_type,
                    confidence=ext_edge.confidence,
                )
            )

    run.status = result.status
    run.completed_at = ended_at
    run.manifest = {
        **run.manifest,
        "input_sha256": actual_sha,
        "input_size_bytes": actual_size,
        "sandbox_mode": sandbox_mode,
        "tool_name": result.tool_name,
        "tool_version": result.tool_version,
        "started_at": started_at.isoformat(),
        "completed_at": ended_at.isoformat(),
        "artefact_count": len(artefact_ids),
        "event_count": len(result.events),
        "edge_count": len(result.edges),
        "warnings": result.warnings,
        "error": result.error,
    }

    await append_custody_event(
        session,
        key_manager,
        tenant_id=run.tenant_id,
        case_id=run.case_id,
        evidence_id=ev.id,
        actor="system:isolated-worker",
        action="analyzed",
        reason=f"Executed {run.method_id}@{run.method_version} ({result.status})",
        object_version=ev.object_version,
        digest=actual_sha,
        extra={"run_id": run.id, "artefact_count": len(artefact_ids)},
    )


async def reconcile_stale_uploads(
    session_factory: async_sessionmaker[AsyncSession],
    vault: LocalWormVault,
    ttl_seconds: int,
) -> int:
    """Quarantine and clean up abandoned pending uploads older than ttl_seconds."""
    cutoff = datetime.now(timezone.utc) - timedelta(seconds=ttl_seconds)
    cleaned = 0
    async with session_factory() as session:
        await set_rls_context(session, service_role="worker")
        stale = list(
            (
                await session.execute(
                    select(Evidence).where(Evidence.status == "pending", Evidence.created_at < cutoff)
                )
            )
            .scalars()
            .all()
        )
        for ev in stale:
            if ev.quarantine_key:
                await vault.delete_quarantine(ev.quarantine_key)
            ev.status = "quarantined"
            session.add(
                AuditLog(
                    tenant_id=ev.tenant_id,
                    case_id=ev.case_id,
                    actor="system:reconciler",
                    action="evidence.upload_expired",
                    resource_type="evidence",
                    resource_id=ev.id,
                    outcome="allowed",
                    metadata_json={"cutoff": cutoff.isoformat()},
                )
            )
            cleaned += 1
        await session.commit()
    return cleaned


async def run_worker_loop(settings: Settings) -> None:
    """Run continuous outbox & reconciliation loop."""
    engine = create_engine(settings.database_url)
    await init_dev_tables(engine)
    session_factory = create_session_factory(engine)
    vault = LocalWormVault(settings.local_vault_dir)
    key_manager = KeyManager(settings.kms_key_id, settings.custody_signing_private_key_b64)

    logger.info("ForensicNexus worker started")
    try:
        while True:
            await process_outbox_batch(session_factory, vault, key_manager, settings.checkpoint_dir)
            await reconcile_stale_uploads(session_factory, vault, settings.upload_session_ttl_seconds)
            await asyncio.sleep(2.0)
    finally:
        await engine.dispose()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    asyncio.run(run_worker_loop(get_settings()))
