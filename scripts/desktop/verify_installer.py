#!/usr/bin/env python3
"""Verify built ForensicNexus Desktop installer artefacts against SHA256SUMS and integrity checks."""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path
from typing import Any

ALLOWED_INSTALLER_EXTENSIONS = {".exe", ".msi", ".deb", ".rpm", ".appimage", ".dmg"}


def verify_installer_artifact(artifact_path: Path, expected_sha256: str | None = None) -> dict[str, Any]:
    errors: list[str] = []
    if not artifact_path.is_file():
        return {"verified": False, "errors": [f"Installer artifact not found: {artifact_path}"]}
    if artifact_path.suffix.lower() not in ALLOWED_INSTALLER_EXTENSIONS:
        errors.append(f"Unsupported desktop installer extension: {artifact_path.suffix!r}")
    size = artifact_path.stat().st_size
    if size < 1024:
        errors.append(f"Installer artifact suspiciously small ({size} bytes)")

    h = hashlib.sha256()
    with artifact_path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    actual_sha = h.hexdigest()

    if expected_sha256 and actual_sha != expected_sha256.lower():
        errors.append(f"SHA-256 mismatch: expected {expected_sha256.lower()}, got {actual_sha}")

    return {
        "verified": len(errors) == 0,
        "artifact": artifact_path.name,
        "size_bytes": size,
        "sha256": actual_sha,
        "errors": errors,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify ForensicNexus Desktop installer integrity")
    parser.add_argument("--artifact", required=True, type=Path)
    parser.add_argument("--expected-sha256", default=None)
    args = parser.parse_args()
    res = verify_installer_artifact(args.artifact, args.expected_sha256)
    print(json.dumps(res, indent=2))
    return 0 if res["verified"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
