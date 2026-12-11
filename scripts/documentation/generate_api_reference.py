#!/usr/bin/env python3
"""
Generate machine-readable API reference summary for `apps/website/content/documentation/openapi-summary.json`
directly from the canonical `contracts/openapi.json` specification.
Never invents endpoints; fails closed if `contracts/openapi.json` is missing or malformed.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[2]
OPENAPI_PATH = REPO_ROOT / "contracts" / "openapi.json"
OUT_PATH = REPO_ROOT / "apps" / "website" / "content" / "documentation" / "openapi-summary.json"


def generate_api_reference() -> dict[str, Any]:
    spec = json.loads(OPENAPI_PATH.read_text(encoding="utf-8"))
    info = spec.get("info") or {}
    paths = spec.get("paths") or {}

    endpoints: list[dict[str, Any]] = []
    for path_str, methods in sorted(paths.items()):
        if not isinstance(methods, dict):
            continue
        for method, meta in sorted(methods.items()):
            if method.lower() not in {"get", "post", "put", "patch", "delete"}:
                continue
            if not isinstance(meta, dict):
                continue
            params = [
                {
                    "name": str(p.get("name", "")),
                    "in": str(p.get("in", "")),
                    "required": bool(p.get("required", False)),
                }
                for p in (meta.get("parameters") or [])
                if isinstance(p, dict)
            ]
            responses = sorted(str(code) for code in (meta.get("responses") or {}).keys())
            endpoints.append(
                {
                    "method": method.upper(),
                    "path": path_str,
                    "summary": str(meta.get("summary") or meta.get("operationId") or path_str),
                    "description": str(meta.get("description") or "").strip(),
                    "tags": [str(t) for t in (meta.get("tags") or ["General"])],
                    "parameters": params,
                    "responses": responses,
                    "requires_auth": not path_str.startswith(("/healthz", "/readyz", "/api/v1/auth/login")),
                }
            )

    summary = {
        "schema_version": "1.0.0",
        "source_file": "contracts/openapi.json",
        "openapi_version": str(spec.get("openapi", "3.1.0")),
        "api_title": str(info.get("title", "ForensicNexus API")),
        "api_version": str(info.get("version", "0.1.0-alpha")),
        "endpoint_count": len(endpoints),
        "endpoints": endpoints,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
    return summary


def main() -> int:
    res = generate_api_reference()
    print(
        json.dumps(
            {
                "written": str(OUT_PATH),
                "api_version": res["api_version"],
                "endpoint_count": res["endpoint_count"],
            },
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
