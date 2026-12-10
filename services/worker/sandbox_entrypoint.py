#!/usr/bin/env python3
"""
ForensicNexus Isolated Sandbox Entrypoint (Task 4).
Runs inside a --network=none --read-only container with ZERO DB credentials,
ZERO signing keys, and original evidence mounted strictly read-only.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path

WORKER_DIR = Path(__file__).resolve().parent
if str(WORKER_DIR) not in sys.path:
    sys.path.insert(0, str(WORKER_DIR))

from adapters.registry import get_adapter  # noqa: E402

CHUNK_SIZE = 64 * 1024


def compute_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        while True:
            buf = f.read(CHUNK_SIZE)
            if not buf:
                break
            h.update(buf)
    return h.hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser(description="Isolated forensic adapter runner")
    parser.add_argument("--method-id", required=True)
    parser.add_argument("--evidence-path", required=True, type=Path)
    parser.add_argument("--expected-sha256", required=True)
    parser.add_argument("--parameters-json", default="{}")
    args = parser.parse_args()

    adapter = get_adapter(args.method_id)
    if adapter is None:
        print(json.dumps({"status": "failed", "error": f"Method {args.method_id!r} is not allowlisted"}))
        return 2

    if not args.evidence_path.exists():
        print(json.dumps({"status": "failed", "error": "Evidence path not found in sandbox"}))
        return 2

    actual_sha = compute_sha256(args.evidence_path)
    if actual_sha != args.expected_sha256:
        print(json.dumps({"status": "failed", "error": f"Sandbox SHA-256 mismatch: expected {args.expected_sha256}, got {actual_sha}"}))
        return 3

    params = json.loads(args.parameters_json)
    res = adapter.run(args.evidence_path, params)
    output = {
        "status": res.status,
        "tool_name": res.tool_name,
        "tool_version": res.tool_version,
        "warnings": res.warnings,
        "error": res.error,
        "artefacts": [{"locator": a.locator, "payload": a.payload, "digest": a.digest} for a in res.artefacts],
        "events": [
            {
                "artefact_index": e.artefact_index,
                "event_type": e.event_type,
                "original_time": e.timestamp.original_time,
                "utc_time": e.timestamp.utc_time.isoformat() if e.timestamp.utc_time else None,
                "uncertainty": e.timestamp.uncertainty,
            }
            for e in res.events
        ],
        "edges": [
            {
                "artefact_index": ed.artefact_index,
                "source_type": ed.source_type,
                "source_label": ed.source_label,
                "relation": ed.relation,
                "target_type": ed.target_type,
                "target_label": ed.target_label,
                "assertion_type": ed.assertion_type,
                "confidence": ed.confidence,
            }
            for ed in res.edges
        ],
    }
    print(json.dumps(output))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
