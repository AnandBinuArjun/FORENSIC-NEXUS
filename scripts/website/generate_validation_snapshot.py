#!/usr/bin/env python3
"""Deterministically generate apps/website/content/validation-snapshot.json from canonical registers.

Sources (single source of truth):
- docs/validation/validation-register.json
- docs/validation/implementation-register.json
- docs/validation/documentation-coverage-register.json
- apps/website/content/releases-manifest.json

Fail-closed: any gate/requirement lacking required evidence fields is emitted with
display_status="UNAVAILABLE" (never promoted). No wall-clock timestamps are embedded,
so output is byte-reproducible for a given set of source registers.

Usage:
  python scripts/website/generate_validation_snapshot.py          # write snapshot
  python scripts/website/generate_validation_snapshot.py --check  # fail if committed snapshot is stale/invalid
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
VAL = ROOT / "docs" / "validation" / "validation-register.json"
IMP = ROOT / "docs" / "validation" / "implementation-register.json"
DOC = ROOT / "docs" / "validation" / "documentation-coverage-register.json"
REL = ROOT / "apps" / "website" / "content" / "releases-manifest.json"
OUT = ROOT / "apps" / "website" / "content" / "validation-snapshot.json"

SNAPSHOT_SCHEMA_VERSION = "1.0.0"
SHA40 = re.compile(r"^[0-9a-f]{40}$")
RUN_ID = re.compile(r"^(\d{8,})\b")
REPO_ACTIONS = "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/runs/"

DISPLAY_STATUSES = frozenset(
    {
        "CI_PASSED",
        "LAB_VALIDATED",
        "IMPLEMENTED_UNVERIFIED",
        "PARTIAL",
        "BLOCKED",
        "PENDING_INDEPENDENT_REVIEW",
        "PRODUCTION_VALIDATED",
        "UNAVAILABLE",
    }
)
DOMAINS = frozenset(
    {"security", "forensic", "desktop", "ai", "infrastructure", "accessibility", "supply-chain", "documentation", "governance", "web"}
)

GATE_DOMAIN = {
    "G-01": "security", "G-02": "security", "G-03": "security", "G-12": "security", "G-19": "security",
    "G-20": "security", "G-21": "security", "G-22": "security",
    "G-04": "forensic", "G-05": "forensic", "G-09": "forensic",
    "G-06": "web", "G-13": "web", "G-07": "documentation", "G-08": "governance",
    "G-10": "ai", "G-11": "governance", "G-14": "accessibility",
    "G-15": "infrastructure", "G-16": "infrastructure", "G-23": "infrastructure",
    "G-17": "supply-chain", "G-18": "supply-chain", "G-24": "governance",
}
REQ_DOMAIN = {
    "REQ-ENT-01": "security", "REQ-ENT-02": "security", "REQ-ENT-03": "forensic",
    "REQ-WEB-01": "web", "REQ-CLI-01": "supply-chain", "REQ-DSK-01": "desktop",
}
PASSED_LAB_GATES = frozenset({"G-09"})  # never auto-promoted; reserved for explicit lab validation


def _sha256(path: Path) -> str:
    # Normalise CRLF so the digest is identical on Windows checkouts and Linux CI.
    return hashlib.sha256(path.read_bytes().replace(b"\r\n", b"\n")).hexdigest()


def _gate_status(raw: str) -> str:
    raw = (raw or "").strip().upper().replace(" ", "_")
    mapping = {
        "PASSED": "CI_PASSED",
        "VALIDATED": "CI_PASSED",
        "PARTIAL": "PARTIAL",
        "BLOCKED": "BLOCKED",
        "PENDING_INDEPENDENT_REVIEW": "PENDING_INDEPENDENT_REVIEW",
        "IMPLEMENTED_UNVERIFIED": "IMPLEMENTED_UNVERIFIED",
    }
    return mapping.get(raw, "UNAVAILABLE")


def _extract_run_urls(ci: dict[str, str]) -> list[str]:
    urls: list[str] = []
    for value in ci.values():
        m = RUN_ID.match(str(value))
        if m:
            urls.append(f"{REPO_ACTIONS}{m.group(1)}")
    return sorted(set(urls))


def build_snapshot() -> dict[str, Any]:
    val = json.loads(VAL.read_text(encoding="utf-8"))
    imp = json.loads(IMP.read_text(encoding="utf-8"))
    doc = json.loads(DOC.read_text(encoding="utf-8"))
    rel = json.loads(REL.read_text(encoding="utf-8"))

    ref_commit = str(val.get("reference_commit", ""))
    ci_urls = _extract_run_urls(val.get("ci_workflows", {}))
    verified_on = str(val.get("validated_at", ""))[:10]

    controls: list[dict[str, Any]] = []
    for gate in val.get("release_gates", []):
        gid = str(gate.get("id", ""))
        scope = str(gate.get("scope", "")).strip()
        status = _gate_status(str(gate.get("status", "")))
        if not gid or not scope or not SHA40.match(ref_commit) or not verified_on:
            status = "UNAVAILABLE"
        controls.append(
            {
                "control_id": gid,
                "kind": "gate",
                "capability": gate.get("requirement"),
                "domain": GATE_DOMAIN.get(gid, "governance"),
                "display_status": status,
                "raw_status": gate.get("status"),
                "validation_scope": scope,
                "tested_commit": ref_commit if SHA40.match(ref_commit) else None,
                "evidence_source": "docs/validation/validation-register.json",
                "ci_run_urls": ci_urls,
                "verified_on": verified_on or None,
                "independent_review": gate.get("independent_review"),
                "known_limitations": scope if status in {"PARTIAL", "BLOCKED", "PENDING_INDEPENDENT_REVIEW"} else None,
            }
        )

    for req in imp.get("requirements", []):
        rid = str(req.get("id", ""))
        commit = str(req.get("source_commit", ""))
        status = _gate_status(str(req.get("status", "")))
        if not rid or not SHA40.match(commit):
            status = "UNAVAILABLE"
        controls.append(
            {
                "control_id": rid,
                "kind": "requirement",
                "capability": req.get("requirement"),
                "domain": REQ_DOMAIN.get(rid, "governance"),
                "display_status": status,
                "raw_status": req.get("status"),
                "validation_scope": req.get("validation_method"),
                "tested_commit": commit if SHA40.match(commit) else None,
                "evidence_source": f"docs/validation/implementation-register.json ({req.get('evidence', 'n/a')})",
                "ci_run_urls": [],
                "verified_on": str(imp.get("updated_at", ""))[:10] or None,
                "independent_review": req.get("approval_required"),
                "known_limitations": req.get("limitations"),
            }
        )

    controls.sort(key=lambda c: c["control_id"])
    latest = (rel.get("releases") or [{}])[0]
    counts: dict[str, int] = {}
    for c in controls:
        counts[c["display_status"]] = counts.get(c["display_status"], 0) + 1

    return {
        "schema_version": SNAPSHOT_SCHEMA_VERSION,
        "source_commit": ref_commit,
        "release_version": val.get("release_version"),
        "release_classification": val.get("release_classification"),
        "source_register_sha256": {
            "validation-register.json": _sha256(VAL),
            "implementation-register.json": _sha256(IMP),
            "documentation-coverage-register.json": _sha256(DOC),
            "releases-manifest.json": _sha256(REL),
        },
        "documented_pages": doc.get("total_documented_pages"),
        "openapi_endpoints": doc.get("openapi_endpoint_count"),
        "release_trust_states": latest.get("trust_states", {}),
        "status_counts": dict(sorted(counts.items())),
        "controls": controls,
    }


def validate_snapshot(snap: dict[str, Any]) -> list[str]:
    errs: list[str] = []
    if snap.get("schema_version") != SNAPSHOT_SCHEMA_VERSION:
        errs.append("unsupported snapshot schema_version")
    if not SHA40.match(str(snap.get("source_commit", ""))):
        errs.append("snapshot source_commit is not a 40-char SHA")
    seen: set[str] = set()
    for c in snap.get("controls", []):
        cid = c.get("control_id")
        if not cid or cid in seen:
            errs.append(f"missing/duplicate control_id: {cid!r}")
        seen.add(str(cid))
        if c.get("display_status") not in DISPLAY_STATUSES:
            errs.append(f"{cid}: invalid display_status {c.get('display_status')!r}")
        if c.get("display_status") == "PRODUCTION_VALIDATED":
            errs.append(f"{cid}: PRODUCTION_VALIDATED must never be auto-emitted")
        if c.get("domain") not in DOMAINS:
            errs.append(f"{cid}: invalid domain {c.get('domain')!r}")
        if c.get("display_status") == "CI_PASSED" and not c.get("tested_commit"):
            errs.append(f"{cid}: CI_PASSED requires tested_commit evidence")
    return errs


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    snap = build_snapshot()
    errs = validate_snapshot(snap)
    if errs:
        for e in errs:
            print(f"ERROR: {e}", file=sys.stderr)
        return 1
    text = json.dumps(snap, indent=2, sort_keys=True) + "\n"
    if args.check:
        if not OUT.is_file() or OUT.read_text(encoding="utf-8").replace("\r\n", "\n") != text:
            print("ERROR: validation-snapshot.json is stale; run generate_validation_snapshot.py", file=sys.stderr)
            return 1
        print(f"VALIDATION_SNAPSHOT_CHECK_PASSED: {len(snap['controls'])} controls")
        return 0
    OUT.write_text(text, encoding="utf-8", newline="\n")
    print(f"Wrote {OUT.relative_to(ROOT)} with {len(snap['controls'])} controls: {snap['status_counts']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
