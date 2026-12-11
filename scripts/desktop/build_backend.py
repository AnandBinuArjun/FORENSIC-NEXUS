#!/usr/bin/env python3
"""
Package ForensicNexus Desktop Python Backend as an auditable `--onedir` PyInstaller sidecar
and generate a SHA-256 runtime manifest for Tauri runtime verification.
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


def main() -> int:
    if shutil.which("pyinstaller") is None:
        print(
            "BLOCKED: PyInstaller is not installed on this host. "
            "Install PyInstaller in a clean build venv or execute via .github/workflows/desktop-ci.yml.",
            file=sys.stderr,
        )
        return 2

    target_triple = f"{platform.system().lower()}-{platform.machine().lower()}"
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

    exe_name = "forensicnexus-backend.exe" if platform.system() == "Windows" else "forensicnexus-backend"
    exe_path = DIST_DIR / "forensicnexus-backend" / exe_name
    if not exe_path.is_file():
        print(f"ERROR: Expected packaged binary not found: {exe_path}", file=sys.stderr)
        return 1

    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    manifest = {
        "schema_version": "1.0.0",
        "binary_name": exe_name,
        "platform": target_triple,
        "built_at": datetime.now(timezone.utc).isoformat(),
        "size_bytes": exe_path.stat().st_size,
        "sha256": _sha256_file(exe_path),
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Packaged desktop backend sidecar: {exe_path} (SHA-256: {manifest['sha256']})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
