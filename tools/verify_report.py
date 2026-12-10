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


def verify_report_dict(report: dict[str, Any], document_path: Path | None = None) -> tuple[bool, list[str]]:
    errors: list[str] = []
    content = report.get("content")
    if not isinstance(content, dict):
        return False, ["Missing report 'content' object"]

    recomputed = hashlib.sha256(jcs_serialize(content).encode("utf-8")).hexdigest()
    if recomputed != report.get("manifest_hash"):
        errors.append(f"Report manifest_hash mismatch: expected {report.get('manifest_hash')}, got {recomputed}")

    key_id = str(report.get("key_id", ""))
    revoked_keys = set(report.get("revoked_key_ids") or [])
    if key_id in revoked_keys:
        errors.append(f"Report signing key_id={key_id!r} is revoked")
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

    if document_path is not None:
        export_binding = report.get("export_binding")
        if not isinstance(export_binding, dict):
            errors.append("Missing 'export_binding' required to verify exported PDF/DOCX document")
        else:
            b_payload = export_binding.get("binding", {})
            b_recomputed = hashlib.sha256(jcs_serialize(b_payload).encode("utf-8")).hexdigest()
            if b_recomputed != export_binding.get("binding_hash"):
                errors.append("Export binding_hash mismatch")
            b_key_id = str(export_binding.get("key_id", ""))
            if b_key_id in revoked_keys or b_key_id in set(export_binding.get("revoked_key_ids") or []):
                errors.append(f"Export binding signing key_id={b_key_id!r} is revoked")
            b_pub = export_binding.get("public_keys", {}).get(b_key_id)
            if not b_pub or not verify_ed25519(b_pub, str(export_binding.get("binding_hash")), str(export_binding.get("signature_b64"))):
                errors.append("Invalid Ed25519 signature on export_binding")
            if b_payload.get("report_manifest_hash") != report.get("manifest_hash"):
                errors.append("export_binding report_manifest_hash does not match report manifest_hash")
            if not document_path.exists():
                errors.append(f"Exported document not found: {document_path}")
            else:
                doc_bytes = document_path.read_bytes()
                doc_sha = hashlib.sha256(doc_bytes).hexdigest()
                if doc_sha != b_payload.get("document_sha256"):
                    errors.append(f"Document SHA-256 mismatch: expected {b_payload.get('document_sha256')}, got {doc_sha}")
                if len(doc_bytes) != b_payload.get("document_size_bytes"):
                    errors.append(f"Document size mismatch: expected {b_payload.get('document_size_bytes')}, got {len(doc_bytes)}")

    return len(errors) == 0, errors


def main() -> int:
    parser = argparse.ArgumentParser(description="ForensicNexus Offline Signed Report Verifier")
    parser.add_argument("--report", required=True, type=Path, help="Path to exported signed report JSON")
    parser.add_argument("--document", type=Path, default=None, help="Optional exported PDF/DOCX file to verify against signed export_binding")
    args = parser.parse_args()
    data = json.loads(args.report.read_text(encoding="utf-8"))
    ok, errors = verify_report_dict(data, args.document)
    if ok:
        print(f"REPORT VERIFIED: {len(data['content']['approved_findings'])} approved finding(s), Ed25519 signature valid.")
        return 0
    print("REPORT VERIFICATION FAILED:", file=sys.stderr)
    for err in errors:
        print(f"  - {err}", file=sys.stderr)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
