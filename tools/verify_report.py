#!/usr/bin/env python3
"""
ForensicNexus Independent Offline Forensic Report Verifier (Phase 12).
Verifies an exported signed report JSON package without requiring the API or database:
- Recomputes RFC 8785 JCS SHA-256 manifest_hash over report content
- Verifies Ed25519 signature against included public key
- Verifies separation of duties (every finding has reviewer != author)
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path
from typing import Any

from verify_manifest import jcs_serialize, verify_ed25519


def verify_report_dict(report: dict[str, Any]) -> tuple[bool, list[str]]:
    errors: list[str] = []
    content = report.get("content")
    if not isinstance(content, dict):
        return False, ["Missing report 'content' object"]

    recomputed = hashlib.sha256(jcs_serialize(content).encode("utf-8")).hexdigest()
    if recomputed != report.get("manifest_hash"):
        errors.append(f"Report manifest_hash mismatch: expected {report.get('manifest_hash')}, got {recomputed}")

    key_id = str(report.get("key_id", ""))
    pub_b64 = report.get("public_keys", {}).get(key_id)
    if not pub_b64:
        errors.append(f"Missing public key for key_id={key_id!r}")
    elif not verify_ed25519(pub_b64, str(report.get("manifest_hash")), str(report.get("signature_b64"))):
        errors.append("Invalid Ed25519 signature on report manifest")

    findings = content.get("approved_findings", [])
    if not findings:
        errors.append("Report contains zero approved findings")
    for f in findings:
        if not f.get("reviewer") or f.get("reviewer") == f.get("author"):
            errors.append(f"Separation of duties violation on finding {f.get('id')}: author={f.get('author')}, reviewer={f.get('reviewer')}")

    return len(errors) == 0, errors


def main() -> int:
    parser = argparse.ArgumentParser(description="ForensicNexus Offline Signed Report Verifier")
    parser.add_argument("--report", required=True, type=Path, help="Path to exported signed report JSON")
    args = parser.parse_args()
    data = json.loads(args.report.read_text(encoding="utf-8"))
    ok, errors = verify_report_dict(data)
    if ok:
        print(f"REPORT VERIFIED: {len(data['content']['approved_findings'])} approved finding(s), Ed25519 signature valid.")
        return 0
    print("REPORT VERIFICATION FAILED:", file=sys.stderr)
    for err in errors:
        print(f"  - {err}", file=sys.stderr)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
