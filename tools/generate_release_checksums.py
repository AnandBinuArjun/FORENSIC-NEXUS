#!/usr/bin/env python3
"""Generate reproducible SHA-256 release checksums for ForensicNexus alpha verification artifacts."""

from __future__ import annotations

import hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TARGETS = [
    "LICENSE",
    "NOTICE",
    "CITATION.cff",
    "contracts/openapi.json",
    "database/migrations/001_core.sql",
    "database/migrations/002_rls_and_governance.sql",
    "database/migrations/003_phases_2_to_5.sql",
    "docs/sbom.cdx.json",
    "tools/verify_manifest.py",
    "tools/verify_report.py",
    "tools/restore_drill.py",
    "tools/verify_readiness.py",
]


def main() -> int:
    lines: list[str] = []
    for rel in TARGETS:
        p = ROOT / rel
        digest = hashlib.sha256(p.read_bytes()).hexdigest()
        lines.append(f"{digest}  {rel}")
    out = ROOT / "docs" / "validation" / "RELEASE_CHECKSUMS.txt"
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {len(lines)} SHA-256 checksums to {out.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
