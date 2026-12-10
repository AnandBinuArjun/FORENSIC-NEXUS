#!/usr/bin/env python3
"""Verify downloaded reference forensic datasets against datasets/dataset_manifest.json."""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path

CHUNK_SIZE = 64 * 1024


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        while True:
            buf = f.read(CHUNK_SIZE)
            if not buf:
                break
            h.update(buf)
    return h.hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify reference dataset SHA-256 digests")
    parser.add_argument("--manifest", type=Path, default=Path("datasets/dataset_manifest.json"))
    parser.add_argument("--dir", type=Path, default=Path(".evidence/datasets"))
    args = parser.parse_args()

    manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    failures = 0
    for ds in manifest.get("datasets", []):
        target = args.dir / ds["id"]
        expected = ds.get("expected_sha256", "")
        if not target.exists():
            print(f"[MISSING] {ds['id']} (download manually from {ds['source_url']})")
            continue
        actual = sha256_file(target)
        if len(expected) == 64 and actual != expected:
            print(f"[MISMATCH] {ds['id']}: expected={expected} actual={actual}", file=sys.stderr)
            failures += 1
        else:
            print(f"[OK] {ds['id']} sha256={actual}")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
