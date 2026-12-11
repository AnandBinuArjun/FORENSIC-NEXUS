#!/usr/bin/env python3
"""
ForensicNexus Website Release Manifest Validator (Schema v2.0.0).

Fails closed on:
- Malformed JSON or unsupported schema version (`schema_version != "2.0.0"`)
- Unknown top-level or security-sensitive keys
- Revoked releases (`revocation_status != "ACTIVE"`)
- Non-SemVer tags, non-HTTPS URLs, non-allowlisted hosts, or temporary CI artefact links
- Duplicate asset filenames
- Installer assets missing a valid 64-hex SHA-256 digest
- Forged `CRYPTOGRAPHICALLY_VERIFIED` status without trusted signing_identity & oidc_issuer
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sync_releases import DEFAULT_REPO, SEMVER_TAG_RE, is_allowed_download_url  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_MANIFEST = REPO_ROOT / "apps" / "website" / "content" / "releases-manifest.json"
SHA256_HEX_RE = re.compile(r"^[0-9a-f]{64}$")
COMMIT_SHA_RE = re.compile(r"^[0-9a-f]{40}$")

ALLOWED_TOP_KEYS = frozenset(
    {
        "schema_version",
        "repository",
        "synced_at_utc",
        "published_release_count",
        "latest_release",
        "distribution_status",
        "status_note",
        "releases",
    }
)
ALLOWED_VERIFICATION_STATUSES = frozenset(
    {
        "CRYPTOGRAPHICALLY_VERIFIED",
        "CHECKSUM_MANIFEST_BOUND_SIGSTORE_PENDING",
        "UNVERIFIED",
    }
)
ALLOWED_ARTIFACT_TYPES = frozenset(
    {"installer", "checksum", "signature", "provenance", "manifest", "sbom", "other"}
)


def validate_manifest(manifest_path: Path) -> dict[str, Any]:
    errors: list[str] = []
    if not manifest_path.is_file():
        return {"verified": False, "errors": [f"Missing release manifest: {manifest_path}"]}

    try:
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
    except Exception as exc:
        return {"verified": False, "errors": [f"Malformed JSON in {manifest_path}: {exc}"]}

    if not isinstance(data, dict):
        return {"verified": False, "errors": ["Root manifest must be a JSON object"]}

    unknown_top = sorted(set(data.keys()) - ALLOWED_TOP_KEYS)
    if unknown_top:
        errors.append(f"Unknown top-level manifest field(s): {unknown_top}")

    if data.get("schema_version") != "2.0.0":
        errors.append(f"Unsupported schema_version: {data.get('schema_version')!r} (expected '2.0.0')")
    if data.get("repository") != DEFAULT_REPO:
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
        tag = str(rel.get("release_tag", ""))
        if not SEMVER_TAG_RE.match(tag):
            errors.append(f"Release[{idx}] has invalid SemVer release_tag: {tag!r}")
        src_commit = str(rel.get("source_commit", ""))
        if not COMMIT_SHA_RE.match(src_commit):
            errors.append(
                f"Release[{idx}] source_commit must be an immutable 40-char commit SHA (got mutable/invalid {src_commit!r})"
            )
        trust = rel.get("trust_states")
        if not isinstance(trust, dict):
            errors.append(f"Release[{idx}] missing explicit trust_states object")
        else:
            if rel.get("prerelease") and trust.get("production_ready") is True:
                errors.append(f"Release[{idx}] prerelease cannot set trust_states.production_ready=true")
            if trust.get("sigstore_signature_verified") is True and rel.get("verification_status") != "CRYPTOGRAPHICALLY_VERIFIED":
                errors.append(f"Release[{idx}] inconsistent sigstore_signature_verified=true vs verification_status")
        if rel.get("revocation_status") != "ACTIVE":
            errors.append(f"Release[{idx}] is not ACTIVE (revocation_status={rel.get('revocation_status')!r})")
        v_status = rel.get("verification_status")
        if v_status not in ALLOWED_VERIFICATION_STATUSES:
            errors.append(f"Release[{idx}] has invalid verification_status: {v_status!r}")
        if v_status == "CRYPTOGRAPHICALLY_VERIFIED":
            if not rel.get("signing_identity") or not rel.get("oidc_issuer"):
                errors.append(f"Release[{idx}] claims CRYPTOGRAPHICALLY_VERIFIED without signing_identity/oidc_issuer")
            if not isinstance(trust, dict) or trust.get("sigstore_signature_verified") is not True:
                errors.append(f"Release[{idx}] claims CRYPTOGRAPHICALLY_VERIFIED while trust_states.sigstore_signature_verified is not true")
            if not isinstance(trust, dict) or trust.get("sha256_integrity_verified") is not True:
                errors.append(f"Release[{idx}] claims CRYPTOGRAPHICALLY_VERIFIED while trust_states.sha256_integrity_verified is not true")
        html_url = str(rel.get("html_url", ""))
        if not is_allowed_download_url(html_url, DEFAULT_REPO):
            errors.append(f"Release[{idx}] html_url is not an allowlisted HTTPS GitHub URL: {html_url!r}")

        seen_assets: set[str] = set()
        for asset in rel.get("assets") or []:
            aname = str(asset.get("name", ""))
            if not aname:
                errors.append(f"Release[{idx}] contains asset with empty name")
                continue
            if aname in seen_assets:
                errors.append(f"Release[{idx}] contains duplicate asset name: {aname!r}")
            seen_assets.add(aname)
            atype = str(asset.get("artifact_type", ""))
            if atype not in ALLOWED_ARTIFACT_TYPES:
                errors.append(f"Release[{idx}] asset {aname!r} has invalid artifact_type: {atype!r}")
            dl = str(asset.get("download_url", ""))
            if not is_allowed_download_url(dl, DEFAULT_REPO):
                errors.append(f"Release[{idx}] asset {aname!r} has disallowed download_url: {dl!r}")
            sha = asset.get("sha256")
            if atype == "installer":
                if not isinstance(sha, str) or not SHA256_HEX_RE.match(sha):
                    errors.append(f"Release[{idx}] installer asset {aname!r} missing valid 64-hex sha256 digest")
            elif sha is not None and (not isinstance(sha, str) or not SHA256_HEX_RE.match(sha)):
                errors.append(f"Release[{idx}] asset {aname!r} has malformed sha256 digest: {sha!r}")

    return {
        "verified": not errors,
        "errors": errors,
        "schema_version": data.get("schema_version"),
        "published_release_count": len(releases),
        "distribution_status": data.get("distribution_status"),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate ForensicNexus website release manifest v2.0.0")
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    args = parser.parse_args()

    result = validate_manifest(args.manifest)
    print(json.dumps(result, indent=2))
    return 0 if result["verified"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
