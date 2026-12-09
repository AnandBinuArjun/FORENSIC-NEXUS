#!/usr/bin/env python3
"""ForensicNexus Restore Verification Drill (FN-10)."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from verify_manifest import verify_manifest_dict


def run_restore_drill(manifest_dir: Path, vault_dir: Path) -> tuple[int, int]:
    """Verify all exported manifests in manifest_dir against restored vault objects."""
    passed = 0
    failed = 0
    for mf in sorted(manifest_dir.glob("*.json")):
        manifest = json.loads(mf.read_text(encoding="utf-8"))
        obj_key = manifest.get("evidence", {}).get("object_key")
        ev_file = (vault_dir / "vault" / obj_key) if obj_key else None
        ok, errs = verify_manifest_dict(manifest, ev_file)
        if ok:
            print(f"[PASS] {mf.name}")
            passed += 1
        else:
            print(f"[FAIL] {mf.name}: {errs}", file=sys.stderr)
            failed += 1
    return passed, failed


def main() -> int:
    parser = argparse.ArgumentParser(description="ForensicNexus Restore Verification Drill")
    parser.add_argument("--manifests", required=True, type=Path)
    parser.add_argument("--vault", required=True, type=Path)
    args = parser.parse_args()
    passed, failed = run_restore_drill(args.manifests, args.vault)
    print(f"Restore drill complete: passed={passed}, failed={failed}")
    return 0 if failed == 0 and passed > 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
