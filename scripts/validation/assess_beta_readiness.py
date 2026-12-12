#!/usr/bin/env python3
"""ForensicNexus Evidence-Driven Release & Beta Readiness Engine.

Reads canonical governance registers (single source of truth):
- docs/validation/validation-register.json
- docs/validation/implementation-register.json
- docs/validation/documentation-coverage-register.json
- apps/website/content/releases-manifest.json

Never advances release maturity solely because CI passes; fails closed whenever
required functional, forensic, security, operational, or independent review gates
remain PARTIAL, BLOCKED, IMPLEMENTED_UNVERIFIED, or PENDING INDEPENDENT REVIEW.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
VAL_REG = ROOT / "docs" / "validation" / "validation-register.json"
IMP_REG = ROOT / "docs" / "validation" / "implementation-register.json"
DOC_REG = ROOT / "docs" / "validation" / "documentation-coverage-register.json"
REL_MAN = ROOT / "apps" / "website" / "content" / "releases-manifest.json"

BETA_REQUIRED_GATES = frozenset({"G-01", "G-02", "G-03", "G-04", "G-05", "G-06", "G-07", "G-08", "G-09", "G-10", "G-12", "G-13", "G-14", "G-17", "G-18", "G-19", "G-20", "G-21", "G-22"})
STABLE_REQUIRED_GATES = BETA_REQUIRED_GATES | frozenset({"G-11", "G-15", "G-16", "G-23", "G-24"})


def evaluate_readiness() -> dict[str, Any]:
    val = json.loads(VAL_REG.read_text(encoding="utf-8"))
    imp = json.loads(IMP_REG.read_text(encoding="utf-8"))
    doc = json.loads(DOC_REG.read_text(encoding="utf-8"))
    rel = json.loads(REL_MAN.read_text(encoding="utf-8"))

    gates = {g["id"]: g for g in val.get("release_gates", [])}
    reqs = {r["id"]: r for r in imp.get("requirements", [])}

    passed_gates = sorted(gid for gid, g in gates.items() if g.get("status") == "PASSED")
    open_gates = [
        {"id": gid, "status": g.get("status"), "requirement": g.get("requirement"), "scope": g.get("scope")}
        for gid, g in sorted(gates.items())
        if g.get("status") != "PASSED"
    ]
    open_reqs = [
        {"id": rid, "status": r.get("status"), "component": r.get("component"), "limitations": r.get("limitations")}
        for rid, r in sorted(reqs.items())
        if r.get("status") not in ("VALIDATED", "PASSED")
    ]

    latest_rel = (rel.get("releases") or [{}])[0]
    trust = latest_rel.get("trust_states") or {}

    beta_blockers: list[str] = []
    for gid in sorted(BETA_REQUIRED_GATES):
        g = gates.get(gid)
        if not g or g.get("status") != "PASSED":
            beta_blockers.append(f"Gate {gid} is {g.get('status') if g else 'MISSING'}")
    for rid, r in sorted(reqs.items()):
        if r.get("status") not in ("VALIDATED", "PASSED"):
            beta_blockers.append(f"Requirement {rid} is {r.get('status')}")
    if not trust.get("clean_machine_tested"):
        beta_blockers.append("Release trust_states.clean_machine_tested is false")

    stable_blockers = list(beta_blockers)
    for gid in sorted(STABLE_REQUIRED_GATES - BETA_REQUIRED_GATES):
        g = gates.get(gid)
        if not g or g.get("status") != "PASSED":
            stable_blockers.append(f"Gate {gid} is {g.get('status') if g else 'MISSING'}")
    if not trust.get("os_code_signed"):
        stable_blockers.append("Release trust_states.os_code_signed is false")
    if not trust.get("production_ready"):
        stable_blockers.append("Release trust_states.production_ready is false")

    if not stable_blockers:
        recommended_stage = "Stable"
    elif not beta_blockers:
        recommended_stage = "Beta"
    else:
        recommended_stage = "Alpha"

    return {
        "schema_version": "1.0.0",
        "release_version": val.get("release_version"),
        "recommended_maturity_stage": recommended_stage,
        "beta_eligible": len(beta_blockers) == 0,
        "stable_eligible": len(stable_blockers) == 0,
        "gates_total": len(gates),
        "gates_passed": len(passed_gates),
        "gates_open": len(open_gates),
        "requirements_total": len(reqs),
        "requirements_open": len(open_reqs),
        "documented_pages": doc.get("total_documented_pages", 0),
        "openapi_endpoints": doc.get("openapi_endpoint_count", 0),
        "release_trust_states": trust,
        "beta_blockers": beta_blockers,
        "stable_blockers": stable_blockers,
        "open_gates": open_gates,
        "open_requirements": open_reqs,
    }


def main() -> int:
    result = evaluate_readiness()
    print(json.dumps(result, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
