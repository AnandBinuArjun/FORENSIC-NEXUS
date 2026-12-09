#!/usr/bin/env python3
"""Generate a CycloneDX 1.5 JSON SBOM for ForensicNexus pinned Python and Node dependencies."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


def parse_requirements(path: Path) -> list[dict[str, str]]:
    items: list[dict[str, str]] = []
    if not path.exists():
        return items
    for line in path.read_text(encoding="utf-8").splitlines():
        s = line.strip()
        if not s or s.startswith("#") or "==" not in s:
            continue
        name, version = s.split("==", 1)
        items.append({"type": "library", "name": name.strip(), "version": version.strip(), "purl": f"pkg:pypi/{name.strip()}@{version.strip()}"})
    return items


def parse_package_json(path: Path) -> list[dict[str, str]]:
    items: list[dict[str, str]] = []
    if not path.exists():
        return items
    pkg = json.loads(path.read_text(encoding="utf-8"))
    for section in ("dependencies", "devDependencies"):
        for name, ver in pkg.get(section, {}).items():
            clean_ver = ver.lstrip("^~")
            items.append({"type": "library", "name": name, "version": clean_ver, "purl": f"pkg:npm/{name}@{clean_ver}"})
    return items


def build_sbom(root: Path) -> dict[str, Any]:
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
    return {
        "bomFormat": "CycloneDX",
        "specVersion": "1.5",
        "version": 1,
        "metadata": {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "component": {"type": "application", "name": "ForensicNexus", "version": "1.0.0", "licenses": [{"license": {"id": "Apache-2.0"}}]},
        },
        "components": components,
    }


def main() -> int:
    root = Path(__file__).resolve().parents[1]
    out = root / "docs" / "sbom.cdx.json"
    sbom = build_sbom(root)
    out.write_text(json.dumps(sbom, indent=2), encoding="utf-8")
    print(f"Wrote SBOM with {len(sbom['components'])} pinned components to {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
