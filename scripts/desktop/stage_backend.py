#!/usr/bin/env python3
"""
ForensicNexus Deterministic Desktop Backend Artifact Staging Utility.

Verifies and stages a packaged PyInstaller --onedir backend distribution into Tauri's
bundle resource directory (`apps/desktop/src-tauri/resources/`):
- Strict manifest schema validation (`schema_version == "2.0.0"`)
- Platform, backend_version, and source_commit verification
- Recursive SHA-256 and file-size verification for every listed file
- Rejects path traversal ('..'), absolute paths, symlinks/reparse points, missing files,
  and unexpected unverified files inside the packaged backend directory
- Preserves nested directory hierarchy and emits a machine-readable validation report
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import sys
from pathlib import Path
from typing import Any


def _sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def stage_backend_resources(
    *,
    manifest_src: Path,
    backend_src_dir: Path,
    target_resources_dir: Path,
    expected_platform: str | None = None,
    expected_version: str | None = None,
    expected_commit: str | None = None,
) -> dict[str, Any]:
    errors: list[str] = []
    if not manifest_src.is_file() or os.path.islink(manifest_src):
        return {"verified": False, "errors": [f"Missing or symlinked backend manifest: {manifest_src}"]}
    if not backend_src_dir.is_dir() or os.path.islink(backend_src_dir):
        return {"verified": False, "errors": [f"Missing or symlinked backend directory: {backend_src_dir}"]}

    try:
        manifest = json.loads(manifest_src.read_text(encoding="utf-8"))
    except Exception as exc:
        return {"verified": False, "errors": [f"Malformed backend-manifest.json: {exc}"]}

    if manifest.get("schema_version") != "2.0.0":
        errors.append(f"Unsupported backend manifest schema_version: {manifest.get('schema_version')!r}")
    if expected_platform and str(manifest.get("platform", "")).lower() != expected_platform.lower():
        errors.append(f"Platform mismatch: expected {expected_platform!r}, got {manifest.get('platform')!r}")
    if expected_version and str(manifest.get("backend_version", "")) != expected_version:
        errors.append(f"Backend version mismatch: expected {expected_version!r}, got {manifest.get('backend_version')!r}")
    if expected_commit and str(manifest.get("source_commit", "")) != expected_commit:
        errors.append(f"Source commit mismatch: expected {expected_commit!r}, got {manifest.get('source_commit')!r}")

    files = manifest.get("files")
    if not isinstance(files, list) or not files:
        return {"verified": False, "errors": errors + ["Backend manifest contains zero file entries"]}

    src_root_str = os.path.realpath(str(backend_src_dir))
    src_prefix = src_root_str + os.sep
    listed_paths: set[str] = set()

    for entry in files:
        rel = str(entry.get("path", ""))
        if not rel or "\x00" in rel or "\\" in rel or ".." in rel.split("/") or Path(rel).is_absolute() or rel.startswith("/"):
            errors.append(f"Unsafe relative path in backend manifest: {rel!r}")
            continue
        if rel in listed_paths:
            errors.append(f"Duplicate file path in backend manifest: {rel!r}")
            continue
        listed_paths.add(rel)

        candidate = os.path.normpath(os.path.join(src_root_str, *rel.split("/")))
        if not candidate.startswith(src_prefix):
            errors.append(f"Manifest path escapes backend root: {rel!r}")
            continue
        if os.path.islink(candidate):
            errors.append(f"Symlink rejected in backend resource: {rel!r}")
            continue
        p = Path(candidate)
        if not p.is_file():
            errors.append(f"Missing backend resource file: {rel}")
            continue
        if p.stat().st_size != int(entry.get("size_bytes", -1)):
            errors.append(f"Size mismatch for {rel}: expected {entry.get('size_bytes')}, got {p.stat().st_size}")
            continue
        actual_sha = _sha256_file(p)
        if actual_sha != str(entry.get("sha256", "")).lower():
            errors.append(f"SHA-256 mismatch for {rel}")

    # Reject unexpected unverified files inside backend_src_dir
    actual_rel_paths: set[str] = set()
    for p in backend_src_dir.rglob("*"):
        if os.path.islink(p):
            errors.append(f"Unexpected symlink inside backend directory: {p.relative_to(backend_src_dir).as_posix()}")
        elif p.is_file():
            actual_rel_paths.add(p.relative_to(backend_src_dir).as_posix())
    unexpected = sorted(actual_rel_paths - listed_paths)
    if unexpected:
        errors.append(f"Unexpected unverified file(s) in backend directory: {unexpected[:10]}")

    if errors:
        return {"verified": False, "errors": errors, "verified_files": 0}

    # Clean deterministic staging into target_resources_dir
    dest_backend = target_resources_dir / "backend"
    if dest_backend.exists():
        shutil.rmtree(dest_backend)
    dest_backend.mkdir(parents=True, exist_ok=True)
    shutil.copy2(manifest_src, target_resources_dir / "backend-manifest.json")
    for rel in sorted(listed_paths):
        src_file = backend_src_dir / Path(*rel.split("/"))
        dst_file = dest_backend / Path(*rel.split("/"))
        dst_file.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src_file, dst_file)

    return {
        "verified": True,
        "errors": [],
        "verified_files": len(listed_paths),
        "platform": manifest.get("platform"),
        "backend_version": manifest.get("backend_version"),
        "source_commit": manifest.get("source_commit"),
        "target_dir": str(target_resources_dir),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Stage and verify PyInstaller backend resources for Tauri bundling")
    parser.add_argument("--manifest", required=True, type=Path)
    parser.add_argument("--backend-dir", required=True, type=Path)
    parser.add_argument("--target-dir", required=True, type=Path)
    parser.add_argument("--expected-platform", default=None)
    parser.add_argument("--expected-version", default=None)
    parser.add_argument("--expected-commit", default=None)
    args = parser.parse_args()

    res = stage_backend_resources(
        manifest_src=args.manifest,
        backend_src_dir=args.backend_dir,
        target_resources_dir=args.target_dir,
        expected_platform=args.expected_platform,
        expected_version=args.expected_version,
        expected_commit=args.expected_commit,
    )
    print(json.dumps(res, indent=2))
    return 0 if res["verified"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
