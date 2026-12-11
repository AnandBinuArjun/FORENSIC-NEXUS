#!/usr/bin/env python3
"""
ForensicNexus Website Release Manifest Validator.

Fails closed if `apps/website/content/releases-manifest.json` contains:
- Malformed JSON or unsupported schema version
- Draft or non-SemVer release entries
- Non-HTTPS or non-allowlisted download hosts
- Temporary GitHub Actions CI artefact links (`/actions/runs/`, `/actions/artifacts/`)
- Inconsistent counts or status fields
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sync_releases import SEMVER_TAG_RE, is_allowed_download_url  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_MANIFEST = REPO_ROOT / "apps" / "website" / "content" / "releases-manifest.json"


def validate_manifest(manifest_path: Path) -> dict[str, Any]:
    errors: list[str] = []
    if not manifest_path.is_file():
        return {"verified": False, "errors": [f"Missing release manifest: {manifest_path}"]}

    try:
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
    except Exception as exc:
        return {"verified": False, "errors": [f"Malformed JSON in {manifest_path}: {exc}"]}

    if data.get("schema_version") != "1.0.0":
        errors.append(f"Unsupported schema_version: {data.get('schema_version')!r}")
    if data.get("repository") != "AnandBinuArjun/FORENSIC-NEXUS":
        errors.append(f"Unexpected repository identifier: {data.get('repository')!r}")

    releases = data.get("releases")
    if not isinstance(releases, list):
        errors.append("Field 'releases' must be a list")
        releases = []

    if data.get("published_release_count") != len(releases):
        errors.append(
            f"published_release_count ({data.get('published_release_count')}) != len(releases) ({len(releases)})"
        )

    if not releases:
        if data.get("latest_release") is not None:
            errors.append("latest_release must be null when published_release_count == 0")
        if data.get("distribution_status") != "NO_PUBLISHED_RELEASES":
            errors.append("distribution_status must be NO_PUBLISHED_RELEASES when zero releases exist")
    else:
        if data.get("distribution_status") != "PUBLISHED":
            errors.append("distribution_status must be PUBLISHED when releases exist")

    for idx, rel in enumerate(releases):
        tag = str(rel.get("tag_name", ""))
        if not SEMVER_TAG_RE.match(tag):
            errors.append(f"Release[{idx}] has invalid SemVer tag: {tag!r}")
        html_url = str(rel.get("html_url", ""))
        if not is_allowed_download_url(html_url):
            errors.append(f"Release[{idx}] html_url is not an allowlisted HTTPS GitHub URL: {html_url!r}")
        for asset in rel.get("assets") or []:
            dl = str(asset.get("download_url", ""))
            if not is_allowed_download_url(dl):
                errors.append(f"Release[{idx}] asset has disallowed download URL: {dl!r}")

    return {
        "verified": not errors,
        "errors": errors,
        "published_release_count": len(releases),
        "distribution_status": data.get("distribution_status"),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate ForensicNexus website release manifest")
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    args = parser.parse_args()

    result = validate_manifest(args.manifest)
    print(json.dumps(result, indent=2))
    return 0 if result["verified"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
