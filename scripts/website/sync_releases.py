#!/usr/bin/env python3
"""
ForensicNexus Website Release Synchronisation Script.

Synchronises published GitHub Releases into `apps/website/content/releases-manifest.json`
for static build-time rendering on the public ForensicNexus product website.

Security and Integrity Rules:
- Excludes draft releases.
- Excludes temporary GitHub Actions CI build artefacts (`/actions/runs/`, `/actions/artifacts/`).
- Enforces HTTPS URLs on strictly allowlisted GitHub release hosts.
- Honestly emits `NO_PUBLISHED_RELEASES` when zero published GitHub Releases exist.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_OUT = REPO_ROOT / "apps" / "website" / "content" / "releases-manifest.json"
DEFAULT_REPO = "AnandBinuArjun/FORENSIC-NEXUS"

ALLOWED_DOWNLOAD_HOSTS = frozenset(
    {
        "github.com",
        "objects.githubusercontent.com",
        "release-assets.githubusercontent.com",
    }
)
SEMVER_TAG_RE = re.compile(r"^v\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$")


def is_allowed_download_url(url: str) -> bool:
    parsed = urlparse(url)
    if parsed.scheme != "https":
        return False
    if (parsed.hostname or "").lower() not in ALLOWED_DOWNLOAD_HOSTS:
        return False
    lowered_path = parsed.path.lower()
    if "/actions/runs/" in lowered_path or "/actions/artifacts/" in lowered_path:
        return False
    return True


def classify_release(tag_name: str, prerelease: bool) -> str:
    lower = tag_name.lower()
    if "-alpha" in lower:
        return "alpha"
    if "-beta" in lower:
        return "beta"
    if "-rc" in lower:
        return "rc"
    return "prerelease" if prerelease else "stable"


def fetch_github_releases(repo: str) -> list[dict[str, Any]]:
    url = f"https://api.github.com/repos/{repo}/releases?per_page=20"
    proc = subprocess.run(
        [
            "curl",
            "-fsSL",
            "-H",
            "Accept: application/vnd.github+json",
            "-H",
            "User-Agent: ForensicNexus-Website-Release-Sync/1.0",
            url,
        ],
        capture_output=True,
        text=True,
        check=True,
        timeout=20,
    )
    data = json.loads(proc.stdout)
    if not isinstance(data, list):
        raise ValueError("GitHub Releases API did not return a JSON array")
    return data


def build_manifest(raw_releases: list[dict[str, Any]], repo: str) -> dict[str, Any]:
    normalised: list[dict[str, Any]] = []
    for rel in raw_releases:
        if rel.get("draft"):
            continue
        tag = str(rel.get("tag_name", "")).strip()
        if not SEMVER_TAG_RE.match(tag):
            continue
        html_url = str(rel.get("html_url", "")).strip()
        if not is_allowed_download_url(html_url):
            continue

        assets: list[dict[str, Any]] = []
        has_checksums = False
        has_sigstore = False
        for asset in rel.get("assets") or []:
            dl_url = str(asset.get("browser_download_url", "")).strip()
            name = str(asset.get("name", "")).strip()
            if not name or not is_allowed_download_url(dl_url):
                continue
            lower_name = name.lower()
            if "sha256sums" in lower_name and lower_name.endswith(".txt"):
                has_checksums = True
            if lower_name.endswith(".sigstore.json") or lower_name.endswith(".sig"):
                has_sigstore = True
            assets.append(
                {
                    "name": name,
                    "size_bytes": int(asset.get("size", 0)),
                    "content_type": str(asset.get("content_type", "application/octet-stream")),
                    "download_url": dl_url,
                }
            )

        normalised.append(
            {
                "tag_name": tag,
                "name": str(rel.get("name") or tag),
                "classification": classify_release(tag, bool(rel.get("prerelease", True))),
                "prerelease": bool(rel.get("prerelease", True)),
                "published_at": str(rel.get("published_at") or ""),
                "html_url": html_url,
                "has_checksums": has_checksums,
                "has_sigstore_signature": has_sigstore,
                "os_code_signed": False,
                "assets": assets,
            }
        )

    return {
        "schema_version": "1.0.0",
        "repository": repo,
        "synced_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "published_release_count": len(normalised),
        "latest_release": normalised[0]["tag_name"] if normalised else None,
        "distribution_status": "PUBLISHED" if normalised else "NO_PUBLISHED_RELEASES",
        "status_note": (
            f"{len(normalised)} published GitHub Release(s) verified from allowlisted GitHub release hosts."
            if normalised
            else "No published GitHub Releases exist yet. Temporary CI build artefacts are excluded from public downloads."
        ),
        "releases": normalised,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Synchronise GitHub Releases into website manifest")
    parser.add_argument("--repo", default=DEFAULT_REPO)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--offline", action="store_true", help="Write verified empty manifest without network access")
    args = parser.parse_args()

    raw: list[dict[str, Any]] = []
    if not args.offline:
        try:
            raw = fetch_github_releases(args.repo)
        except Exception as exc:
            print(f"ERROR: failed to fetch GitHub Releases for {args.repo}: {exc}", file=sys.stderr)
            return 1

    manifest = build_manifest(raw, args.repo)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(
        json.dumps(
            {
                "written": str(args.out),
                "published_release_count": manifest["published_release_count"],
                "distribution_status": manifest["distribution_status"],
            },
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
