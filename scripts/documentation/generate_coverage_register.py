#!/usr/bin/env python3
"""Generate docs/validation/documentation-coverage-register.json from website documentation sources."""

from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REGISTRY_TS = ROOT / "apps" / "website" / "lib" / "documentation" / "registry.ts"
OPENAPI_SUMMARY = ROOT / "apps" / "website" / "content" / "documentation" / "openapi-summary.json"
OUT_PATH = ROOT / "docs" / "validation" / "documentation-coverage-register.json"


def _current_commit() -> str:
    proc = subprocess.run(["git", "rev-parse", "HEAD"], cwd=str(ROOT), capture_output=True, text=True, check=False)
    return proc.stdout.strip() if proc.returncode == 0 else "UNKNOWN"


def _extract_array(block: str, field: str) -> list[str]:
    m = re.search(rf"{field}:\s*\[([^\]]*)\]", block, re.DOTALL)
    if not m:
        return []
    return re.findall(r'"([^"]+)"', m.group(1))


def _extract_str(block: str, field: str) -> str:
    m = re.search(rf'{field}:\s*"([^"]+)"', block)
    return m.group(1) if m else ""


def build_register() -> dict[str, object]:
    text = REGISTRY_TS.read_text(encoding="utf-8")
    commit = _current_commit()
    openapi = json.loads(OPENAPI_SUMMARY.read_text(encoding="utf-8"))

    # Split article entries by `slug: [`
    chunks = re.split(r"(?=\bslug:\s*\[)", text)
    entries: list[dict[str, object]] = []
    for chunk in chunks[1:]:
        slug_parts = _extract_array(chunk, "slug")
        if not slug_parts:
            continue
        entries.append(
            {
                "page": f"/docs/{'/'.join(slug_parts)}",
                "title": _extract_str(chunk, "title"),
                "audience": _extract_array(chunk, "audience"),
                "edition": _extract_array(chunk, "editions"),
                "feature_maturity": _extract_str(chunk, "featureStatus"),
                "product_version": _extract_str(chunk, "productVersion"),
                "source_commit": commit,
                "last_reviewed": _extract_str(chunk, "lastReviewed"),
                "source_files": _extract_array(chunk, "sourceFiles"),
                "validation_state": _extract_str(chunk, "validationStatus"),
                "publication_state": _extract_str(chunk, "documentationStatus"),
            }
        )

    # Add top-level documentation & learning hubs
    hubs = [
        {
            "page": "/docs",
            "title": "Documentation Centre",
            "audience": ["All Roles"],
            "edition": ["All Editions"],
            "feature_maturity": "AVAILABLE",
            "product_version": "v0.1.0-alpha",
            "source_commit": commit,
            "last_reviewed": "2026-12-11",
            "source_files": ["apps/website/app/docs/page.tsx", "apps/website/lib/documentation/registry.ts"],
            "validation_state": "AUTOMATED_TEST_VALIDATED",
            "publication_state": "PUBLISHED",
        },
        {
            "page": "/docs/api",
            "title": "Interactive OpenAPI Reference",
            "audience": ["Developer", "Backend Engineer", "Integrator"],
            "edition": ["Enterprise", "Local Workstation"],
            "feature_maturity": "AVAILABLE",
            "product_version": "v0.1.0-alpha",
            "source_commit": commit,
            "last_reviewed": "2026-12-11",
            "source_files": ["contracts/openapi.json", "apps/website/content/documentation/openapi-summary.json"],
            "validation_state": "AUTOMATED_TEST_VALIDATED",
            "publication_state": "PUBLISHED",
        },
        {
            "page": "/contribute",
            "title": "Contribution Centre",
            "audience": ["Contributor", "Developer", "Forensic Researcher", "Security Researcher"],
            "edition": ["Source Repository"],
            "feature_maturity": "AVAILABLE",
            "product_version": "v0.1.0-alpha",
            "source_commit": commit,
            "last_reviewed": "2026-12-11",
            "source_files": ["CONTRIBUTING.md", "AGENTS.md", "SECURITY.md"],
            "validation_state": "AUTOMATED_TEST_VALIDATED",
            "publication_state": "PUBLISHED",
        },
        {
            "page": "/learn",
            "title": "Learning Academy",
            "audience": ["Student", "Investigator", "Researcher", "Administrator"],
            "edition": ["All Editions"],
            "feature_maturity": "AVAILABLE",
            "product_version": "v0.1.0-alpha",
            "source_commit": commit,
            "last_reviewed": "2026-12-11",
            "source_files": ["FORENSIC_METHODOLOGY.md", "apps/website/app/learn/page.tsx"],
            "validation_state": "AUTOMATED_TEST_VALIDATED",
            "publication_state": "PUBLISHED",
        },
        {
            "page": "/help",
            "title": "Help & Troubleshooting Centre",
            "audience": ["Investigator", "Administrator", "Evaluator"],
            "edition": ["All Editions"],
            "feature_maturity": "AVAILABLE",
            "product_version": "v0.1.0-alpha",
            "source_commit": commit,
            "last_reviewed": "2026-12-11",
            "source_files": ["SECURITY.md", "apps/website/app/help/page.tsx"],
            "validation_state": "AUTOMATED_TEST_VALIDATED",
            "publication_state": "PUBLISHED",
        },
    ]

    all_pages = hubs + entries
    return {
        "schema_version": "1.0.0",
        "source_commit": commit,
        "openapi_endpoint_count": openapi["endpoint_count"],
        "total_documented_pages": len(all_pages),
        "pages": all_pages,
    }


def main() -> int:
    reg = build_register()
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(reg, indent=2) + "\n", encoding="utf-8")
    print(f"Generated {OUT_PATH.relative_to(ROOT)} with {reg['total_documented_pages']} documented pages.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
