#!/usr/bin/env python3
"""Generate a deterministic CycloneDX 1.5 JSON SBOM for ForensicNexus pinned Python and Node dependencies."""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


def _sha256_file(path: Path) -> str | None:
    if not path.is_file():
        return None
    return hashlib.sha256(path.read_bytes()).hexdigest()


def _git_commit(root: Path) -> str:
    try:
        proc = subprocess.run(
            ["git", "rev-parse", "HEAD"],
            cwd=root,
            capture_output=True,
            text=True,
            check=True,
            shell=False,
        )
        return proc.stdout.strip()
    except Exception:
        return "unknown"


def parse_requirements(path: Path) -> list[dict[str, str]]:
    items: list[dict[str, str]] = []
    if not path.exists():
        return items
    for line in path.read_text(encoding="utf-8").splitlines():
        s = line.strip()
        if not s or s.startswith("#") or "==" not in s:
            continue
        name, version = s.split("==", 1)
        purl = f"pkg:pypi/{name.strip()}@{version.strip()}"
        items.append(
            {
                "type": "library",
                "bom-ref": purl,
                "name": name.strip(),
                "version": version.strip(),
                "purl": purl,
            }
        )
    return items


def parse_package_json(path: Path) -> list[dict[str, str]]:
    items: list[dict[str, str]] = []
    if not path.exists():
        return items
    pkg = json.loads(path.read_text(encoding="utf-8"))
    for section in ("dependencies", "devDependencies"):
        for name, ver in pkg.get(section, {}).items():
            clean_ver = ver.lstrip("^~")
            purl = f"pkg:npm/{name}@{clean_ver}"
            items.append(
                {
                    "type": "library",
                    "bom-ref": purl,
                    "name": name,
                    "version": clean_ver,
                    "purl": purl,
                }
            )
    return items


def build_sbom(root: Path, *, version: str = "0.1.0-alpha") -> dict[str, Any]:
    seen: set[str] = set()
    components: list[dict[str, str]] = []
    for comp in (
        parse_requirements(root / "services" / "api" / "requirements.txt")
        + parse_requirements(root / "services" / "worker" / "requirements.txt")
        + parse_package_json(root / "apps" / "web" / "package.json")
    ):
        if comp["purl"] not in seen:
            seen.add(comp["purl"])
            components.append(comp)
    components.sort(key=lambda c: c["purl"])

    lockfiles = [
        "services/api/requirements.txt",
        "services/worker/requirements.txt",
        "apps/web/package.json",
        "apps/web/package-lock.json",
    ]
    properties: list[dict[str, str]] = [
        {"name": "forensicnexus:source_commit", "value": _git_commit(root)},
        {"name": "forensicnexus:release_classification", "value": "Alpha"},
    ]
    for lf in lockfiles:
        digest = _sha256_file(root / lf)
        if digest:
            properties.append({"name": f"forensicnexus:lockfile_sha256:{lf}", "value": digest})

    return {
        "bomFormat": "CycloneDX",
        "specVersion": "1.5",
        "version": 1,
        "metadata": {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "component": {
                "type": "application",
                "bom-ref": f"pkg:github/AnandBinuArjun/FORENSIC-NEXUS@{version}",
                "name": "ForensicNexus",
                "version": version,
                "licenses": [{"license": {"id": "Apache-2.0"}}],
            },
            "properties": properties,
        },
        "components": components,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate CycloneDX 1.5 SBOM for ForensicNexus")
    parser.add_argument("--version", default="0.1.0-alpha", help="Application version recorded in SBOM metadata")
    parser.add_argument("--output", type=Path, default=None, help="Output JSON path (default: docs/sbom.cdx.json)")
    args = parser.parse_args()

    root = Path(__file__).resolve().parents[1]
    out = args.output or (root / "docs" / "sbom.cdx.json")
    sbom = build_sbom(root, version=args.version)
    out.write_text(json.dumps(sbom, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote CycloneDX 1.5 SBOM ({len(sbom['components'])} pinned components, version={args.version}) to {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
