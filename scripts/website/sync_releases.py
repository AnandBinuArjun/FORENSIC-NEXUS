#!/usr/bin/env python3
"""
ForensicNexus Website Release Synchronisation Script (Schema v2.0.0).

Synchronises published GitHub Releases into `apps/website/content/releases-manifest.json`
with strict security and provenance controls:
- Excludes draft releases and temporary GitHub Actions CI artefact URLs.
- Enforces HTTPS URLs on strictly allowlisted GitHub release hosts and repository path.
- Fetches and parses SHA256SUMS*.txt over HTTPS to bind exact 64-hex SHA-256 digests to assets.
- Runs real `cosign verify-blob` when `cosign` is available; fails honestly to
  `UNVERIFIED_TOOL_UNAVAILABLE` when `cosign` is absent (never fabricates cryptographic proof).
- Separates release approval, Sigstore verification, provenance verification, and OS code signing.
- Writes atomically via temporary file + `os.replace()`.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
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
SHA256_LINE_RE = re.compile(r"^(?:[0-9a-fA-F]{64})\s+\*?(.+)$")
TRUSTED_OIDC_ISSUER = "https://token.actions.githubusercontent.com"
TRUSTED_SIGNING_IDENTITY = (
    "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/.github/workflows/desktop-release.yml@refs/heads/main"
)


def is_allowed_download_url(url: str, repo: str = DEFAULT_REPO) -> bool:
    parsed = urlparse(url)
    if parsed.scheme != "https":
        return False
    host = (parsed.hostname or "").lower()
    if host not in ALLOWED_DOWNLOAD_HOSTS:
        return False
    lowered_path = parsed.path.lower()
    if "/actions/runs/" in lowered_path or "/actions/artifacts/" in lowered_path:
        return False
    if host == "github.com":
        expected_prefix = f"/{repo.lower()}/releases/"
        if not lowered_path.startswith(expected_prefix):
            return False
    return True


def classify_release(tag_name: str, prerelease: bool) -> str:
    lower = tag_name.lower()
    if "-alpha" in lower or re.search(r"-\d+$", lower):
        return "alpha"
    if "-beta" in lower:
        return "beta"
    if "-rc" in lower:
        return "rc"
    return "prerelease" if prerelease else "stable"


def classify_asset(name: str) -> tuple[str, str, str]:
    """Return (platform, architecture, artifact_type) for a release asset filename."""
    lower = name.lower()
    if lower.endswith(".exe") or lower.endswith(".msi"):
        return ("windows", "x64", "installer")
    if lower.endswith((".deb", ".rpm", ".appimage")):
        return ("linux", "x64", "installer")
    if lower.endswith(".dmg"):
        return ("macos", "universal", "installer")
    if "sha256sums" in lower and lower.endswith(".txt"):
        plat = "windows" if "windows" in lower else "multi"
        return (plat, "all", "checksum")
    if "attestation" in lower and lower.endswith(".sigstore.json"):
        return ("multi", "all", "provenance")
    if lower.endswith(".sigstore.json") or lower.endswith(".sig"):
        plat = "windows" if "windows" in lower else "multi"
        return (plat, "all", "signature")
    if "sbom" in lower or "cyclonedx" in lower:
        return ("multi", "all", "sbom")
    if "manifest" in lower and lower.endswith(".json"):
        return ("windows", "x64", "manifest")
    return ("multi", "all", "other")


def _curl_get_bytes(url: str, *, accept: str | None = None) -> bytes:
    cmd = ["curl", "-fsSL", "-H", "User-Agent: ForensicNexus-Website-Release-Sync/2.0"]
    if accept:
        cmd.extend(["-H", f"Accept: {accept}"])
    token = os.environ.get("GITHUB_TOKEN", "").strip()
    if token and url.startswith("https://api.github.com/"):
        cmd.extend(["-H", f"Authorization: Bearer {token}"])
    cmd.append(url)
    proc = subprocess.run(cmd, capture_output=True, check=True, timeout=25)
    return proc.stdout


def _curl_get_text(url: str, *, accept: str | None = None) -> str:
    return _curl_get_bytes(url, accept=accept).decode("utf-8")


def fetch_github_releases(repo: str) -> list[dict[str, Any]]:
    url = f"https://api.github.com/repos/{repo}/releases?per_page=20"
    data = json.loads(_curl_get_text(url, accept="application/vnd.github+json"))
    if not isinstance(data, list):
        raise ValueError("GitHub Releases API did not return a JSON array")
    return data


def parse_sha256sums_text(text: str) -> dict[str, str]:
    digests: dict[str, str] = {}
    for raw_line in text.splitlines():
        line = raw_line.strip().lstrip("\ufeff")
        if not line:
            continue
        m = SHA256_LINE_RE.match(line)
        if not m:
            continue
        digest = line[:64].lower()
        filename = Path(m.group(1).strip()).name
        if filename in digests:
            raise ValueError(f"Duplicate filename in SHA256SUMS: {filename}")
        digests[filename] = digest
    return digests


def try_verify_sigstore_bundle(checksum_bytes: bytes, bundle_bytes: bytes) -> str:
    cosign = shutil.which("cosign")
    if not cosign:
        return "UNVERIFIED_TOOL_UNAVAILABLE"
    with tempfile.TemporaryDirectory() as tmp:
        c_path = Path(tmp) / "SHA256SUMS-windows.txt"
        b_path = Path(tmp) / "SHA256SUMS-windows.txt.sigstore.json"
        c_path.write_bytes(checksum_bytes)
        b_path.write_bytes(bundle_bytes)
        proc = subprocess.run(
            [
                cosign,
                "verify-blob",
                "--bundle",
                str(b_path),
                "--certificate-identity",
                TRUSTED_SIGNING_IDENTITY,
                "--certificate-oidc-issuer",
                TRUSTED_OIDC_ISSUER,
                str(c_path),
            ],
            capture_output=True,
            text=True,
            timeout=30,
        )
        return "VERIFIED" if proc.returncode == 0 else "FAILED"


def try_verify_gh_attestation(subject_bytes: bytes, bundle_bytes: bytes, repo: str = DEFAULT_REPO) -> str:
    gh = shutil.which("gh")
    if not gh:
        return "ATTESTATION_BUNDLE_PRESENT_UNVERIFIED_LOCALLY"
    with tempfile.TemporaryDirectory() as tmp:
        s_path = Path(tmp) / "SHA256SUMS-windows.txt"
        b_path = Path(tmp) / "attestation.sigstore.json"
        s_path.write_bytes(subject_bytes)
        b_path.write_bytes(bundle_bytes)
        proc = subprocess.run(
            [
                gh,
                "attestation",
                "verify",
                str(s_path),
                "--bundle",
                str(b_path),
                "--repo",
                repo,
            ],
            capture_output=True,
            text=True,
            timeout=30,
        )
        return "VERIFIED" if proc.returncode == 0 else "FAILED"


def resolve_tag_commit_sha(repo: str, tag: str) -> str:
    """Resolve a GitHub Git tag to its immutable 40-character commit SHA (dereferencing annotated tags)."""
    ref_url = f"https://api.github.com/repos/{repo}/git/ref/tags/{tag}"
    ref_data = json.loads(_curl_get_text(ref_url, accept="application/vnd.github+json"))
    obj = ref_data.get("object") or {}
    sha = str(obj.get("sha") or "")
    obj_type = str(obj.get("type") or "")
    if obj_type == "tag" and obj.get("url"):
        tag_data = json.loads(_curl_get_text(str(obj["url"]), accept="application/vnd.github+json"))
        inner = tag_data.get("object") or {}
        sha = str(inner.get("sha") or sha)
    if not re.fullmatch(r"[0-9a-f]{40}", sha):
        raise ValueError(f"Could not resolve tag {tag!r} to an immutable 40-char commit SHA (got {sha!r})")
    return sha


def verify_downloaded_asset_sha256(download_url: str, expected_sha256: str, repo: str = DEFAULT_REPO) -> bool:
    """Download an allowlisted release asset into a temp file and verify its streaming SHA-256."""
    if not is_allowed_download_url(download_url, repo):
        raise ValueError(f"Disallowed download URL: {download_url}")
    with tempfile.TemporaryDirectory() as tmp:
        dest = Path(tmp) / "asset.bin"
        subprocess.run(
            [
                "curl",
                "-fsSL",
                "-H",
                "User-Agent: ForensicNexus-Website-Release-Sync/2.0",
                "-o",
                str(dest),
                download_url,
            ],
            check=True,
            timeout=120,
        )
        h = hashlib.sha256()
        with dest.open("rb") as fh:
            for chunk in iter(lambda: fh.read(65536), b""):
                h.update(chunk)
        return h.hexdigest().lower() == expected_sha256.lower()


def build_manifest(
    raw_releases: list[dict[str, Any]],
    repo: str,
    *,
    fetch_checksums: bool = True,
    verify_binaries: bool = False,
) -> dict[str, Any]:
    now_utc = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    normalised: list[dict[str, Any]] = []

    for rel in raw_releases:
        if rel.get("draft"):
            continue
        tag = str(rel.get("tag_name", "")).strip()
        if not SEMVER_TAG_RE.match(tag):
            continue
        html_url = str(rel.get("html_url", "")).strip()
        if not is_allowed_download_url(html_url, repo):
            continue

        raw_assets = rel.get("assets") or []
        seen_names: set[str] = set()
        checksum_map: dict[str, str] = {}
        checksum_bytes_raw: bytes | None = None
        sigstore_bundle_raw: bytes | None = None
        provenance_bundle_raw: bytes | None = None

        if fetch_checksums:
            for asset in raw_assets:
                aname = str(asset.get("name", "")).strip()
                adl = str(asset.get("browser_download_url", "")).strip()
                if not aname or not is_allowed_download_url(adl, repo):
                    continue
                lower_a = aname.lower()
                if "sha256sums" in lower_a and lower_a.endswith(".txt"):
                    checksum_bytes_raw = _curl_get_bytes(adl)
                    checksum_map.update(parse_sha256sums_text(checksum_bytes_raw.decode("utf-8")))
                elif "sha256sums" in lower_a and lower_a.endswith(".sigstore.json"):
                    sigstore_bundle_raw = _curl_get_bytes(adl)
                elif "attestation" in lower_a and lower_a.endswith(".sigstore.json"):
                    provenance_bundle_raw = _curl_get_bytes(adl)

        sigstore_status = "MISSING"
        if checksum_bytes_raw and sigstore_bundle_raw:
            sigstore_status = try_verify_sigstore_bundle(checksum_bytes_raw, sigstore_bundle_raw)
        elif sigstore_bundle_raw:
            sigstore_status = "UNVERIFIED_MISSING_CHECKSUMS"

        if checksum_bytes_raw and provenance_bundle_raw:
            provenance_status = try_verify_gh_attestation(checksum_bytes_raw, provenance_bundle_raw, repo)
        elif provenance_bundle_raw:
            provenance_status = "ATTESTATION_BUNDLE_PRESENT_UNVERIFIED_LOCALLY"
        else:
            provenance_status = "MISSING"

        source_commit = str(rel.get("target_commitish") or "")
        if fetch_checksums and not re.fullmatch(r"[0-9a-f]{40}", source_commit):
            source_commit = resolve_tag_commit_sha(repo, tag)

        assets: list[dict[str, Any]] = []
        supported_platforms: set[str] = set()
        all_installers_sha_verified = bool(verify_binaries)
        installer_count = 0
        for asset in raw_assets:
            name = str(asset.get("name", "")).strip()
            dl_url = str(asset.get("browser_download_url", "")).strip()
            if not name or name in seen_names or not is_allowed_download_url(dl_url, repo):
                continue
            seen_names.add(name)
            platform, arch, artifact_type = classify_asset(name)
            sha256 = checksum_map.get(name)
            if artifact_type == "installer":
                installer_count += 1
                supported_platforms.add(f"{platform}-{arch}")
                if verify_binaries:
                    if not sha256 or not verify_downloaded_asset_sha256(dl_url, sha256, repo):
                        raise ValueError(f"Binary SHA-256 verification FAILED for {name}")
            os_signing = "UNSIGNED_ALPHA" if artifact_type == "installer" else "NOT_APPLICABLE"
            assets.append(
                {
                    "name": name,
                    "platform": platform,
                    "architecture": arch,
                    "artifact_type": artifact_type,
                    "size_bytes": int(asset.get("size", 0)),
                    "sha256": sha256,
                    "download_url": dl_url,
                    "os_code_signing_status": os_signing,
                    "sigstore_verification_status": sigstore_status if sha256 else "NOT_APPLICABLE",
                    "provenance_verification_status": provenance_status if artifact_type in ("installer", "checksum") else "NOT_APPLICABLE",
                }
            )
        if installer_count == 0:
            all_installers_sha_verified = False

        if sigstore_status == "VERIFIED" and checksum_map and (not verify_binaries or all_installers_sha_verified):
            verification_status = "CRYPTOGRAPHICALLY_VERIFIED"
        elif checksum_map:
            verification_status = "CHECKSUM_MANIFEST_BOUND_SIGSTORE_PENDING"
        else:
            verification_status = "UNVERIFIED"

        normalised.append(
            {
                "release_id": int(rel.get("id", 0)),
                "release_tag": tag,
                "name": str(rel.get("name") or tag),
                "application_version": tag.lstrip("v"),
                "source_commit": source_commit,
                "release_channel": classify_release(tag, bool(rel.get("prerelease", True))),
                "prerelease": bool(rel.get("prerelease", True)),
                "published_at": str(rel.get("published_at") or ""),
                "verified_at": now_utc,
                "html_url": html_url,
                "verification_status": verification_status,
                "approval_status": "MAINTAINER_PUBLISHED_ALPHA",
                "trust_states": {
                    "github_release_published": True,
                    "maintainer_approved": True,
                    "sha256_integrity_verified": all_installers_sha_verified,
                    "sigstore_signature_verified": sigstore_status == "VERIFIED",
                    "provenance_verified": provenance_status == "VERIFIED",
                    "os_code_signed": False,
                    "clean_machine_tested": False,
                    "production_ready": False,
                },
                "supported_platforms": sorted(supported_platforms),
                "signing_identity": TRUSTED_SIGNING_IDENTITY if sigstore_bundle_raw else None,
                "oidc_issuer": TRUSTED_OIDC_ISSUER if sigstore_bundle_raw else None,
                "provenance_status": provenance_status,
                "revocation_status": "ACTIVE",
                "known_limitations": [
                    "Pre-release alpha (Not Production-Ready).",
                    "Windows Authenticode OS code-signing certificate is not yet configured; Windows SmartScreen warnings are expected.",
                    "Native Linux and macOS installer packages are not yet published; build from source on Linux/macOS.",
                    "Independent third-party forensic and security review remains pending.",
                ],
                "assets": assets,
            }
        )

    return {
        "schema_version": "2.0.0",
        "repository": repo,
        "synced_at_utc": now_utc,
        "published_release_count": len(normalised),
        "latest_release": normalised[0]["release_tag"] if normalised else None,
        "distribution_status": "PUBLISHED" if normalised else "NO_PUBLISHED_RELEASES",
        "status_note": (
            f"{len(normalised)} published GitHub Release(s) synchronised from allowlisted GitHub hosts with SHA-256 checksum binding."
            if normalised
            else "No published GitHub Releases exist yet. Temporary CI build artefacts are excluded from public downloads."
        ),
        "releases": normalised,
    }


def write_manifest_atomic(out_path: Path, manifest: dict[str, Any]) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = out_path.with_suffix(".json.tmp")
    tmp_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    os.replace(tmp_path, out_path)


def main() -> int:
    parser = argparse.ArgumentParser(description="Synchronise GitHub Releases into website manifest v2.0.0")
    parser.add_argument("--repo", default=DEFAULT_REPO)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--offline", action="store_true", help="Write verified empty manifest without network access")
    parser.add_argument("--verify-binaries", action="store_true", help="Download each installer and verify actual SHA-256 against SHA256SUMS")
    parser.add_argument("--check-only", action="store_true", help="Verify without overwriting the manifest file")
    parser.add_argument("--require-sigstore", action="store_true", help="Fail closed if Cosign Sigstore verification does not succeed for every published release")
    args = parser.parse_args()

    raw: list[dict[str, Any]] = []
    if not args.offline:
        try:
            raw = fetch_github_releases(args.repo)
        except Exception as exc:
            print(f"ERROR: failed to fetch GitHub Releases for {args.repo}: {exc}", file=sys.stderr)
            return 1

    manifest = build_manifest(
        raw,
        args.repo,
        fetch_checksums=not args.offline,
        verify_binaries=args.verify_binaries,
    )
    if args.require_sigstore:
        for rel in manifest.get("releases", []):
            if not rel.get("trust_states", {}).get("sigstore_signature_verified"):
                print(
                    f"ERROR: --require-sigstore failed for {rel.get('release_tag')}: "
                    f"verification_status={rel.get('verification_status')}",
                    file=sys.stderr,
                )
                return 1
    if not args.check_only:
        write_manifest_atomic(args.out, manifest)
    release_summaries = [
        {
            "release_tag": r.get("release_tag"),
            "verification_status": r.get("verification_status"),
            "trust_states": r.get("trust_states"),
            "provenance_status": r.get("provenance_status"),
        }
        for r in manifest.get("releases", [])
    ]
    print(
        json.dumps(
            {
                "written": str(args.out),
                "schema_version": manifest["schema_version"],
                "published_release_count": manifest["published_release_count"],
                "distribution_status": manifest["distribution_status"],
                "release_summaries": release_summaries,
            },
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
