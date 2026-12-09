"""Custody ledger engine: RFC 8785 JCS chaining, Ed25519 signing, checkpoints, and manifest export."""

from __future__ import annotations

import base64
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .crypto import KeyManager, jcs_canonicalize, sha256_hex, verify_ed25519_signature
from .models import CustodyCheckpoint, CustodyEvent, Evidence, Outbox

GENESIS_PREV_HASH = "0" * 64
SCHEMA_VERSION = "1.0"


def compute_custody_event_hash(
    *,
    schema_version: str,
    tenant_id: str,
    case_id: str,
    evidence_id: str,
    seq: int,
    prev_hash: str,
    payload: dict[str, Any],
) -> str:
    """Compute RFC 8785 JCS + SHA-256 hash of a custody event."""
    envelope = {
        "schema_version": schema_version,
        "tenant_id": tenant_id,
        "case_id": case_id,
        "evidence_id": evidence_id,
        "seq": seq,
        "prev_hash": prev_hash,
        "payload": payload,
    }
    return sha256_hex(jcs_canonicalize(envelope))


async def append_custody_event(
    session: AsyncSession,
    key_manager: KeyManager,
    *,
    tenant_id: str,
    case_id: str,
    evidence_id: str,
    actor: str,
    action: str,
    reason: str,
    object_version: str | None = None,
    digest: str | None = None,
    source_custodian: str | None = None,
    destination_custodian: str | None = None,
    extra: dict[str, Any] | None = None,
) -> CustodyEvent:
    """
    Append a signed, hash-chained custody event and enqueue an outbox checkpoint event.
    Serializes per-evidence sequence via SELECT ... ORDER BY seq DESC LIMIT 1 FOR UPDATE (on Postgres).
    """
    stmt = (
        select(CustodyEvent)
        .where(CustodyEvent.evidence_id == evidence_id)
        .order_by(CustodyEvent.seq.desc())
        .limit(1)
    )
    if session.bind is not None and session.bind.dialect.name == "postgresql":
        stmt = stmt.with_for_update()
    last_event = (await session.execute(stmt)).scalar_one_or_none()

    next_seq = 1 if last_event is None else int(last_event.seq) + 1
    prev_hash = GENESIS_PREV_HASH if last_event is None else last_event.event_hash

    payload: dict[str, Any] = {
        "actor": actor,
        "action": action,
        "reason": reason,
        "utc_time": datetime.now(timezone.utc).isoformat(),
        "clock_source": "system_utc",
        "clock_uncertainty_seconds": 1.0,
        "object_version": object_version,
        "digest": digest,
        "source_custodian": source_custodian,
        "destination_custodian": destination_custodian,
    }
    if extra:
        payload["extra"] = extra

    event_hash = compute_custody_event_hash(
        schema_version=SCHEMA_VERSION,
        tenant_id=tenant_id,
        case_id=case_id,
        evidence_id=evidence_id,
        seq=next_seq,
        prev_hash=prev_hash,
        payload=payload,
    )
    signing_key = key_manager.active_key
    signature = signing_key.sign(event_hash)

    event = CustodyEvent(
        tenant_id=tenant_id,
        case_id=case_id,
        evidence_id=evidence_id,
        seq=next_seq,
        schema_version=SCHEMA_VERSION,
        payload=payload,
        prev_hash=prev_hash,
        event_hash=event_hash,
        signature=signature,
        key_id=signing_key.key_id,
    )
    session.add(event)

    # Transactional outbox for external checkpointing
    session.add(
        Outbox(
            tenant_id=tenant_id,
            case_id=case_id,
            topic="custody.checkpoint",
            idempotency_key=f"{evidence_id}:seq:{next_seq}",
            payload={
                "tenant_id": tenant_id,
                "case_id": case_id,
                "evidence_id": evidence_id,
                "seq": next_seq,
                "event_hash": event_hash,
            },
        )
    )
    return event


def verify_custody_chain(
    events: list[CustodyEvent],
    public_keys: dict[str, str],
) -> bool:
    """Verify sequence continuity, genesis hash, JCS event hashes, and Ed25519 signatures."""
    expected_prev = GENESIS_PREV_HASH
    for idx, ev in enumerate(events, start=1):
        if ev.seq != idx:
            return False
        if ev.prev_hash != expected_prev:
            return False
        recomputed = compute_custody_event_hash(
            schema_version=ev.schema_version,
            tenant_id=ev.tenant_id,
            case_id=ev.case_id,
            evidence_id=ev.evidence_id,
            seq=ev.seq,
            prev_hash=ev.prev_hash,
            payload=ev.payload,
        )
        if recomputed != ev.event_hash:
            return False
        pub_b64 = public_keys.get(ev.key_id)
        if not pub_b64 or not verify_ed25519_signature(pub_b64, ev.event_hash, ev.signature):
            return False
        expected_prev = ev.event_hash
    return True


def write_checkpoint_to_store(
    checkpoint_dir: Path,
    checkpoint: CustodyCheckpoint,
) -> str:
    """Write an immutable external checkpoint JSON file (append-only store simulation)."""
    checkpoint_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{checkpoint.evidence_id}_seq_{checkpoint.last_seq}_{checkpoint.id}.json"
    target = checkpoint_dir / filename
    doc = {
        "checkpoint_id": checkpoint.id,
        "tenant_id": checkpoint.tenant_id,
        "case_id": checkpoint.case_id,
        "evidence_id": checkpoint.evidence_id,
        "last_seq": checkpoint.last_seq,
        "head_event_hash": checkpoint.head_event_hash,
        "checkpoint_hash": checkpoint.checkpoint_hash,
        "signature_b64": base64.b64encode(checkpoint.signature).decode("ascii"),
        "key_id": checkpoint.key_id,
        "created_at": checkpoint.created_at.isoformat(),
    }
    target.write_bytes(jcs_canonicalize(doc))
    return str(target)


def build_export_manifest(
    evidence: Evidence,
    events: list[CustodyEvent],
    checkpoints: list[CustodyCheckpoint],
    public_keys: dict[str, str],
) -> dict[str, Any]:
    """Build an offline-verifiable signed evidence manifest."""
    return {
        "manifest_version": "1.0",
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "evidence": {
            "id": evidence.id,
            "tenant_id": evidence.tenant_id,
            "case_id": evidence.case_id,
            "status": evidence.status,
            "sha256": evidence.sha256,
            "size_bytes": evidence.size_bytes,
            "object_key": evidence.object_key,
            "object_version": evidence.object_version,
            "legal_hold": evidence.legal_hold,
            "retain_until": evidence.retain_until.isoformat() if evidence.retain_until else None,
            "source": evidence.source,
        },
        "public_keys": public_keys,
        "custody_events": [
            {
                "tenant_id": ev.tenant_id,
                "case_id": ev.case_id,
                "evidence_id": ev.evidence_id,
                "seq": ev.seq,
                "schema_version": ev.schema_version,
                "payload": ev.payload,
                "prev_hash": ev.prev_hash,
                "event_hash": ev.event_hash,
                "signature_b64": base64.b64encode(ev.signature).decode("ascii"),
                "key_id": ev.key_id,
                "created_at": ev.created_at.isoformat(),
            }
            for ev in events
        ],
        "checkpoints": [
            {
                "id": cp.id,
                "last_seq": cp.last_seq,
                "head_event_hash": cp.head_event_hash,
                "checkpoint_hash": cp.checkpoint_hash,
                "signature_b64": base64.b64encode(cp.signature).decode("ascii"),
                "key_id": cp.key_id,
                "external_ref": cp.external_ref,
                "created_at": cp.created_at.isoformat(),
            }
            for cp in checkpoints
        ],
    }
