#!/usr/bin/env python3
"""
Package ForensicNexus Desktop Python Backend as an auditable `--onedir` PyInstaller sidecar
and generate a COMPLETE recursive SHA-256 runtime manifest for Tauri runtime verification.
"""

from __future__ import annotations

import hashlib
import json
import platform
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
ENTRYPOINT = ROOT / "services" / "desktop-runtime" / "backend" / "desktop_entrypoint.py"
DIST_DIR = ROOT / "services" / "desktop-runtime" / "dist"
MANIFEST_PATH = ROOT / "services" / "desktop-runtime" / "manifests" / "backend-manifest.json"


def _sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def _git_commit() -> str:
    try:
        proc = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, capture_output=True, text=True, check=True, shell=False)
        return proc.stdout.strip()
    except Exception:
        return "unknown"


def build_recursive_manifest(bundle_dir: Path, *, binary_name: str, backend_version: str = "0.1.0-alpha.1") -> dict[str, Any]:
    """Generate a complete recursive SHA-256 inventory of every file inside the packaged runtime directory."""
    files: list[dict[str, Any]] = []
    for p in sorted(bundle_dir.rglob("*")):
        if p.is_file():
            rel = p.relative_to(bundle_dir).as_posix()
            files.append({"path": rel, "size_bytes": p.stat().st_size, "sha256": _sha256_file(p)})
    exe_path = bundle_dir / binary_name
    return {
        "schema_version": "2.0.0",
        "backend_version": backend_version,
        "source_commit": _git_commit(),
        "platform": platform.system().lower(),
        "architecture": platform.machine().lower(),
        "binary_name": binary_name,
        "binary_sha256": _sha256_file(exe_path) if exe_path.is_file() else "",
        "file_count": len(files),
        "built_at": datetime.now(timezone.utc).isoformat(),
        "files": files,
    }


def main() -> int:
    if shutil.which("pyinstaller") is None:
        print(
            "BLOCKED: PyInstaller is not installed on this host. "
            "Execute via .github/workflows/desktop-ci.yml or .github/workflows/desktop-release.yml.",
            file=sys.stderr,
        )
        return 2

    cmd = [
        "pyinstaller",
        "--noconfirm",
        "--clean",
        "--onedir",
        "--name",
        "forensicnexus-backend",
        "--distpath",
        str(DIST_DIR),
        "--paths",
        str(ROOT / "services" / "api"),
        str(ENTRYPOINT),
    ]
    proc = subprocess.run(cmd, cwd=ROOT, check=False, shell=False)
    if proc.returncode != 0:
        return proc.returncode

    bundle_dir = DIST_DIR / "forensicnexus-backend"
    exe_name = "forensicnexus-backend.exe" if platform.system() == "Windows" else "forensicnexus-backend"
    if not (bundle_dir / exe_name).is_file():
        print(f"ERROR: Expected packaged binary not found: {bundle_dir / exe_name}", file=sys.stderr)
        return 1

    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    manifest = build_recursive_manifest(bundle_dir, binary_name=exe_name)
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Packaged desktop backend ({manifest['file_count']} files, binary SHA-256: {manifest['binary_sha256']})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
