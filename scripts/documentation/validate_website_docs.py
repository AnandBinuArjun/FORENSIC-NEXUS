#!/usr/bin/env python3
"""Validate the ForensicNexus Website Documentation, API Reference, Learning Academy & Help Centre.

Fails closed if:
- apps/website/content/documentation/openapi-summary.json drifts from contracts/openapi.json.
- Required documentation platform pages/components are missing.
- Any sourceFiles path referenced in apps/website/lib/documentation/registry.ts does not exist.
- Prohibited secret patterns appear in website documentation sources.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OPENAPI_SRC = ROOT / "contracts" / "openapi.json"
OPENAPI_SUMMARY = ROOT / "apps" / "website" / "content" / "documentation" / "openapi-summary.json"
REGISTRY_TS = ROOT / "apps" / "website" / "lib" / "documentation" / "registry.ts"
LLMS_TXT = ROOT / "apps" / "website" / "public" / "llms.txt"

REQUIRED_FILES = [
    ROOT / "apps" / "website" / "app" / "docs" / "page.tsx",
    ROOT / "apps" / "website" / "app" / "docs" / "[...slug]" / "page.tsx",
    ROOT / "apps" / "website" / "app" / "docs" / "api" / "page.tsx",
    ROOT / "apps" / "website" / "app" / "contribute" / "page.tsx",
    ROOT / "apps" / "website" / "app" / "learn" / "page.tsx",
    ROOT / "apps" / "website" / "app" / "help" / "page.tsx",
    ROOT / "docs" / "validation" / "documentation-coverage-register.json",
    ROOT / "apps" / "website" / "components" / "documentation" / "DocsSearch.tsx",
    ROOT / "apps" / "website" / "components" / "documentation" / "DocsShell.tsx",
    ROOT / "apps" / "website" / "components" / "documentation" / "ApiExplorer.tsx",
    REGISTRY_TS,
    OPENAPI_SUMMARY,
    LLMS_TXT,
]

SECRET_PATTERNS = [
    re.compile(r"sk-live-[A-Za-z0-9]{12,}"),
    re.compile(r"ghp_[A-Za-z0-9]{20,}"),
    re.compile(r"AKIA[0-9A-Z]{16}"),
    re.compile(r"BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY"),
]

HTTP_METHODS = {"get", "post", "put", "patch", "delete", "options", "head"}


def validate() -> list[str]:
    errors: list[str] = []

    for path in REQUIRED_FILES:
        if not path.is_file():
            errors.append(f"Missing required documentation file: {path.relative_to(ROOT)}")

    if errors:
        return errors

    # 1. Verify OpenAPI summary matches contracts/openapi.json exactly
    raw_openapi = json.loads(OPENAPI_SRC.read_text(encoding="utf-8"))
    summary = json.loads(OPENAPI_SUMMARY.read_text(encoding="utf-8"))

    expected_ops: set[tuple[str, str]] = set()
    for path_str, path_item in raw_openapi.get("paths", {}).items():
        if not isinstance(path_item, dict):
            continue
        for method in path_item:
            if method.lower() in HTTP_METHODS:
                expected_ops.add((method.upper(), path_str))

    actual_ops: set[tuple[str, str]] = {
        (ep["method"].upper(), ep["path"]) for ep in summary.get("endpoints", [])
    }

    if summary.get("endpoint_count") != len(expected_ops):
        errors.append(
            f"openapi-summary.json endpoint_count={summary.get('endpoint_count')} "
            f"does not match contracts/openapi.json ({len(expected_ops)}). "
            "Run scripts/documentation/generate_api_reference.py."
        )

    if expected_ops != actual_ops:
        missing = sorted(expected_ops - actual_ops)
        extra = sorted(actual_ops - expected_ops)
        errors.append(f"OpenAPI endpoint mismatch: missing={missing[:5]}, extra={extra[:5]}")

    # 2. Verify all sourceFiles referenced in registry.ts exist in repo
    registry_text = REGISTRY_TS.read_text(encoding="utf-8")
    for match in re.finditer(r"sourceFiles:\s*\[([^\]]+)\]", registry_text, re.DOTALL):
        items = re.findall(r'"([^"]+)"', match.group(1))
        for rel in items:
            if not (ROOT / rel).exists():
                errors.append(f"registry.ts references non-existent sourceFile: {rel}")

    # 3. Verify llms.txt reflects current routes and no stale zero-release claim
    llms_text = LLMS_TXT.read_text(encoding="utf-8")
    if "Zero published GitHub Releases exist yet" in llms_text:
        errors.append("apps/website/public/llms.txt contains stale 'Zero published GitHub Releases exist yet' claim")
    for route in ("/docs", "/docs/api", "/contribute", "/learn", "/help", "/compare"):
        if route not in llms_text:
            errors.append(f"apps/website/public/llms.txt is missing route reference: {route}")

    # 4. Scan website documentation files for prohibited secret patterns
    for path in REQUIRED_FILES:
        text = path.read_text(encoding="utf-8")
        for pat in SECRET_PATTERNS:
            if pat.search(text):
                errors.append(f"Prohibited secret pattern {pat.pattern!r} matched in {path.relative_to(ROOT)}")

    return errors


def main() -> int:
    errors = validate()
    if errors:
        for err in errors:
            print(f"ERROR: {err}", file=sys.stderr)
        return 1
    summary = json.loads(OPENAPI_SUMMARY.read_text(encoding="utf-8"))
    print(
        f"WEBSITE_DOCS_VALIDATION_PASSED: {summary['endpoint_count']} OpenAPI endpoints synced, "
        f"{len(REQUIRED_FILES)} required platform files verified."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
