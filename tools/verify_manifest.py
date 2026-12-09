#!/usr/bin/env python3
"""
ForensicNexus Independent Offline Manifest Verifier.
Verifies exported evidence manifests (RFC 8785 JCS, SHA-256 chain, Ed25519 signatures,
external checkpoints, and optional raw evidence file hash/size) without requiring the API or DB.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import math
import sys
from pathlib import Path
from typing import Any

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

GENESIS_PREV_HASH = "0" * 64
CHUNK_SIZE = 64 * 1024


def jcs_serialize(value: Any) -> str:
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, int):
        return str(value)
    if isinstance(value, float):
        if math.isnan(value) or math.isinf(value):
            raise ValueError("Invalid float for RFC 8785 JCS")
        if value == 0.0:
            return "0"
        s = json.dumps(value)
        return s[:-2] if s.endswith(".0") else s
    if isinstance(value, str):
        return json.dumps(value, ensure_ascii=False)
    if isinstance(value, list):
        return "[" + ",".join(jcs_serialize(v) for v in value) + "]"
    if isinstance(value, dict):
        items = sorted(value.items(), key=lambda kv: kv[0].encode("utf-16-be"))
        return "{" + ",".join(f"{json.dumps(k, ensure_ascii=False)}:{jcs_serialize(v)}" for k, v in items) + "}"
    raise TypeError(f"Unsupported type: {type(value)!r}")


def verify_ed25519(pub_b64: str, digest_hex: str, sig_b64: str) -> bool:
    try:
        pub = Ed25519PublicKey.from_public_bytes(base64.b64decode(pub_b64.encode("ascii")))
        sig = base64.b64decode(sig_b64.encode("ascii"))
        pub.verify(sig, digest_hex.encode("ascii"))
        return True
    except (ValueError, InvalidSignature):
        return False


def verify_manifest_dict(manifest: dict[str, Any], evidence_file: Path | None = None) -> tuple[bool, list[str]]:
    """Verify manifest integrity. Returns (ok, messages)."""
    errors: list[str] = []
    public_keys: dict[str, str] = manifest.get("public_keys", {})
    events: list[dict[str, Any]] = manifest.get("custody_events", [])
    checkpoints: list[dict[str, Any]] = manifest.get("checkpoints", [])
    ev = manifest.get("evidence", {})

    if not events:
        errors.append("Manifest contains zero custody events")
        return False, errors

    expected_prev = GENESIS_PREV_HASH
    events_by_seq: dict[int, dict[str, Any]] = {}

    for idx, event in enumerate(events, start=1):
        seq = event.get("seq")
        if seq != idx:
            errors.append(f"Sequence gap or mismatch at index {idx}: got seq={seq}")
            continue
        if event.get("prev_hash") != expected_prev:
            errors.append(f"Chain break at seq {seq}: prev_hash mismatch")

        envelope = {
            "schema_version": event.get("schema_version"),
            "tenant_id": event.get("tenant_id"),
            "case_id": event.get("case_id"),
            "evidence_id": event.get("evidence_id"),
            "seq": seq,
            "prev_hash": event.get("prev_hash"),
            "payload": event.get("payload"),
        }
        recomputed = hashlib.sha256(jcs_serialize(envelope).encode("utf-8")).hexdigest()
        if recomputed != event.get("event_hash"):
            errors.append(f"Event hash mismatch at seq {seq}")

        key_id = event.get("key_id", "")
        pub_b64 = public_keys.get(key_id)
        if not pub_b64:
            errors.append(f"Missing public key for key_id={key_id} at seq {seq}")
        elif not verify_ed25519(pub_b64, str(event.get("event_hash")), str(event.get("signature_b64"))):
            errors.append(f"Invalid Ed25519 signature at seq {seq}")

        expected_prev = str(event.get("event_hash"))
        events_by_seq[seq] = event

    for cp in checkpoints:
        last_seq = cp.get("last_seq")
        target_ev = events_by_seq.get(last_seq)
        if not target_ev:
            errors.append(f"Checkpoint {cp.get('id')} references missing seq {last_seq}")
            continue
        if cp.get("head_event_hash") != target_ev.get("event_hash"):
            errors.append(f"Checkpoint {cp.get('id')} head_event_hash mismatch at seq {last_seq}")

        cp_envelope = {
            "checkpoint_id": cp.get("id"),
            "tenant_id": ev.get("tenant_id"),
            "case_id": ev.get("case_id"),
            "evidence_id": ev.get("id"),
            "last_seq": last_seq,
            "head_event_hash": cp.get("head_event_hash"),
        }
        recomputed_cp = hashlib.sha256(jcs_serialize(cp_envelope).encode("utf-8")).hexdigest()
        if recomputed_cp != cp.get("checkpoint_hash"):
            errors.append(f"Checkpoint hash mismatch for {cp.get('id')}")

        pub_b64 = public_keys.get(cp.get("key_id", ""))
        if not pub_b64 or not verify_ed25519(pub_b64, str(cp.get("checkpoint_hash")), str(cp.get("signature_b64"))):
            errors.append(f"Invalid checkpoint signature for {cp.get('id')}")

    if evidence_file is not None:
        if not evidence_file.exists():
            errors.append(f"Evidence file not found: {evidence_file}")
        else:
            hasher = hashlib.sha256()
            size = 0
            with open(evidence_file, "rb") as f:
                while True:
                    chunk = f.read(CHUNK_SIZE)
                    if not chunk:
                        break
                    hasher.update(chunk)
                    size += len(chunk)
            if hasher.hexdigest() != ev.get("sha256"):
                errors.append(f"Evidence file SHA-256 mismatch: expected {ev.get('sha256')}, got {hasher.hexdigest()}")
            if size != ev.get("size_bytes"):
                errors.append(f"Evidence file size mismatch: expected {ev.get('size_bytes')}, got {size}")

    return len(errors) == 0, errors


def main() -> int:
    parser = argparse.ArgumentParser(description="ForensicNexus Independent Offline Manifest Verifier")
    parser.add_argument("--manifest", required=True, type=Path, help="Path to exported manifest JSON")
    parser.add_argument("--evidence-file", type=Path, default=None, help="Optional path to evidence bytes to verify")
    args = parser.parse_args()

    manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    ok, errors = verify_manifest_dict(manifest, args.evidence_file)
    max_cp = max((cp.get("last_seq", 0) for cp in manifest.get("checkpoints", [])), default=0)
    total_events = len(manifest.get("custody_events", []))
    tail = max(0, total_events - max_cp)

    if ok:
        print(f"VERIFIED: {total_events} custody events, {len(manifest.get('checkpoints', []))} checkpoints, uncheckpointed_tail={tail}")
        return 0
    print("VERIFICATION FAILED:", file=sys.stderr)
    for err in errors:
        print(f"  - {err}", file=sys.stderr)
    return 1


if __name__ == "__main__":
    sys.exit(main())
