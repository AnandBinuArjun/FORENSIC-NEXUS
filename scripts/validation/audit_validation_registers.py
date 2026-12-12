#!/usr/bin/env python3
"""Audit cross-register consistency across ForensicNexus validation & governance JSON files.

Fails closed if:
- Any required register file is missing or malformed JSON.
- Commit SHAs are malformed (must be 40-char lowercase hex).
- Gate or requirement statuses use unsupported values.
- A gate explicitly marked BLOCKED or PENDING INDEPENDENT REVIEW is falsely promoted to PASSED
  without removing its blocker metadata, or a prerelease claims production_ready=true.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
VAL_REG = ROOT / "docs" / "validation" / "validation-register.json"
IMP_REG = ROOT / "docs" / "validation" / "implementation-register.json"
DOC_REG = ROOT / "docs" / "validation" / "documentation-coverage-register.json"
REL_MAN = ROOT / "apps" / "website" / "content" / "releases-manifest.json"

SHA40_RE = re.compile(r"^[0-9a-f]{40}$")
ALLOWED_GATE_STATUSES = frozenset(
    {
        "NOT_STARTED",
        "IN_PROGRESS",
        "IMPLEMENTED_UNVERIFIED",
        "PARTIAL",
        "PASSED",
        "FAILED",
        "BLOCKED",
        "PENDING INDEPENDENT REVIEW",
        "PENDING_INDEPENDENT_REVIEW",
        "NOT_APPLICABLE",
    }
)
ALLOWED_REQ_STATUSES = frozenset(
    {
        "NOT_STARTED",
        "IN_PROGRESS",
        "IMPLEMENTED_UNVERIFIED",
        "PARTIAL",
        "VALIDATED",
        "PASSED",
        "FAILED",
        "BLOCKED",
        "PENDING_INDEPENDENT_REVIEW",
        "NOT_APPLICABLE",
    }
)


def audit() -> list[str]:
    errors: list[str] = []
    for path in (VAL_REG, IMP_REG, DOC_REG, REL_MAN):
        if not path.is_file():
            errors.append(f"Missing required register file: {path.relative_to(ROOT)}")
    if errors:
        return errors

    val = json.loads(VAL_REG.read_text(encoding="utf-8"))
    imp = json.loads(IMP_REG.read_text(encoding="utf-8"))
    doc = json.loads(DOC_REG.read_text(encoding="utf-8"))
    rel = json.loads(REL_MAN.read_text(encoding="utf-8"))

    # 1. Validate 40-char commit SHAs across all registers
    if not SHA40_RE.match(str(val.get("reference_commit", ""))):
        errors.append(f"validation-register.json has invalid reference_commit: {val.get('reference_commit')!r}")
    if not SHA40_RE.match(str(imp.get("baseline_commit", ""))):
        errors.append(f"implementation-register.json has invalid baseline_commit: {imp.get('baseline_commit')!r}")
    if not SHA40_RE.match(str(doc.get("source_commit", ""))):
        errors.append(f"documentation-coverage-register.json has invalid source_commit: {doc.get('source_commit')!r}")

    # 2. Validate validation-register.json release gates
    seen_gates: set[str] = set()
    for gate in val.get("release_gates", []):
        gid = str(gate.get("id", ""))
        status = str(gate.get("status", ""))
        scope = str(gate.get("scope", ""))
        if not gid:
            errors.append("validation-register.json contains a gate with empty id")
            continue
        if gid in seen_gates:
            errors.append(f"Duplicate gate id in validation-register.json: {gid}")
        seen_gates.add(gid)
        if status not in ALLOWED_GATE_STATUSES:
            errors.append(f"Gate {gid} has invalid status: {status!r}")
        if status == "PASSED" and ("BLOCKED" in scope.upper() or not scope.strip()):
            errors.append(f"Gate {gid} claims PASSED with empty or BLOCKED scope: {scope!r}")

    # 3. Validate implementation-register.json requirements
    seen_reqs: set[str] = set()
    for req in imp.get("requirements", []):
        rid = str(req.get("id", ""))
        status = str(req.get("status", ""))
        commit = str(req.get("source_commit", ""))
        if rid in seen_reqs:
            errors.append(f"Duplicate requirement id in implementation-register.json: {rid}")
        seen_reqs.add(rid)
        if status not in ALLOWED_REQ_STATUSES:
            errors.append(f"Requirement {rid} has invalid status: {status!r}")
        if not SHA40_RE.match(commit):
            errors.append(f"Requirement {rid} has invalid source_commit: {commit!r}")

    # 4. Validate documentation-coverage-register.json count parity
    pages = doc.get("pages", [])
    if doc.get("total_documented_pages") != len(pages):
        errors.append(
            f"documentation-coverage-register.json total_documented_pages={doc.get('total_documented_pages')} "
            f"!= len(pages)={len(pages)}"
        )

    # 5. Cross-check release maturity honesty: alpha release cannot claim production_ready=true
    is_alpha = str(val.get("release_classification", "")).lower() == "alpha"
    for r in rel.get("releases", []):
        if is_alpha and r.get("trust_states", {}).get("production_ready") is True:
            errors.append(f"Release {r.get('release_tag')} claims production_ready=true while classification is Alpha")

    return errors


def main() -> int:
    errors = audit()
    if errors:
        for err in errors:
            print(f"ERROR: {err}", file=sys.stderr)
        return 1
    val = json.loads(VAL_REG.read_text(encoding="utf-8"))
    imp = json.loads(IMP_REG.read_text(encoding="utf-8"))
    doc = json.loads(DOC_REG.read_text(encoding="utf-8"))
    print(
        f"VALIDATION_REGISTERS_AUDIT_PASSED: {len(val.get('release_gates', []))} gates, "
        f"{len(imp.get('requirements', []))} requirements, {doc.get('total_documented_pages')} documented pages verified."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
