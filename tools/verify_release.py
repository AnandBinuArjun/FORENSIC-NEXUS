#!/usr/bin/env python3
"""
ForensicNexus Independent Offline Release Verification Tool.

Verifies a prepared or downloaded release directory:
- SHA-256 checksum verification against SHA256SUMS.txt
- Missing artefacts and unexpected extra artefacts detection
- Modified release file detection
- CycloneDX 1.5 SBOM schema, version, and component integrity
- Release provenance metadata (version, source commit SHA, repository)
- Optional Ed25519 or Sigstore bundle presence / detached signature verification

Returns exit code 0 on PASS, 1 on FAIL, with optional --json machine-readable output.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import sys
from pathlib import Path
from typing import Any

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey


def _sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def parse_sha256sums(path: Path) -> dict[str, str]:
    entries: dict[str, str] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        s = line.strip()
        if not s or s.startswith("#"):
            continue
        parts = s.split(maxsplit=1)
        if len(parts) != 2:
            raise ValueError(f"Malformed SHA256SUMS line: {s!r}")
        digest, filename = parts[0].lower(), parts[1].lstrip("*").strip()
        if len(digest) != 64 or any(c not in "0123456789abcdef" for c in digest):
            raise ValueError(f"Invalid SHA-256 digest in SHA256SUMS: {digest!r}")
        entries[filename] = digest
    return entries


def verify_release_dir(
    release_dir: Path,
    *,
    expected_version: str | None = None,
    expected_commit: str | None = None,
    require_signature: bool = False,
    ed25519_public_key_b64: str | None = None,
    allow_unexpected_files: bool = False,
) -> dict[str, Any]:
    errors: list[str] = []
    checks: dict[str, Any] = {}

    if not release_dir.is_dir():
        return {"verified": False, "errors": [f"Release directory not found: {release_dir}"], "checks": checks}

    sums_path = release_dir / "SHA256SUMS.txt"
    if not sums_path.is_file():
        return {"verified": False, "errors": ["Missing SHA256SUMS.txt manifest"], "checks": checks}

    try:
        expected_sums = parse_sha256sums(sums_path)
    except ValueError as exc:
        return {"verified": False, "errors": [str(exc)], "checks": checks}

    if not expected_sums:
        errors.append("SHA256SUMS.txt contains zero entries")

    # 1. Verify every listed artefact exists and matches SHA-256
    verified_files: list[str] = []
    for rel_name, expected_digest in expected_sums.items():
        target = release_dir / rel_name
        if not target.is_file():
            errors.append(f"Missing release artefact listed in SHA256SUMS.txt: {rel_name}")
            continue
        actual_digest = _sha256_file(target)
        if actual_digest != expected_digest:
            errors.append(
                f"Checksum mismatch for {rel_name}: expected {expected_digest}, got {actual_digest}"
            )
        else:
            verified_files.append(rel_name)
    checks["checksums_verified"] = len(verified_files)

    # 2. Detect unexpected artefacts in release_dir (excluding SHA256SUMS.txt & signature sidecars)
    allowed_sidecars = {
        "SHA256SUMS.txt",
        "SHA256SUMS.txt.sigstore.json",
        "SHA256SUMS.txt.sig",
    }
    if not allow_unexpected_files:
        actual_names = {p.name for p in release_dir.iterdir() if p.is_file()}
        unexpected = sorted(actual_names - set(expected_sums.keys()) - allowed_sidecars)
        if unexpected:
            errors.append(f"Unexpected unverified artefact(s) in release directory: {unexpected}")

    # 3. Validate CycloneDX SBOM if present
    sbom_path = release_dir / "sbom.cdx.json"
    if sbom_path.is_file():
        try:
            sbom = json.loads(sbom_path.read_text(encoding="utf-8"))
            if sbom.get("bomFormat") != "CycloneDX" or not sbom.get("specVersion"):
                errors.append("sbom.cdx.json is not a valid CycloneDX document")
            comp = sbom.get("metadata", {}).get("component", {})
            sbom_ver = str(comp.get("version", ""))
            if expected_version and sbom_ver != expected_version.lstrip("v"):
                errors.append(
                    f"SBOM version mismatch: expected {expected_version.lstrip('v')!r}, got {sbom_ver!r}"
                )
            components = sbom.get("components", [])
            if not isinstance(components, list) or len(components) == 0:
                errors.append("sbom.cdx.json contains zero components")
            checks["sbom_components"] = len(components) if isinstance(components, list) else 0
        except Exception as exc:
            errors.append(f"Failed to parse sbom.cdx.json: {exc}")
    else:
        errors.append("Missing required SBOM file: sbom.cdx.json")

    # 4. Validate release-provenance.json
    prov_path = release_dir / "release-provenance.json"
    if prov_path.is_file():
        try:
            prov = json.loads(prov_path.read_text(encoding="utf-8"))
            if expected_version and prov.get("release_version") != expected_version:
                errors.append(
                    f"Provenance release_version mismatch: expected {expected_version!r}, got {prov.get('release_version')!r}"
                )
            if expected_commit and prov.get("source_commit") != expected_commit:
                errors.append(
                    f"Provenance source_commit mismatch: expected {expected_commit!r}, got {prov.get('source_commit')!r}"
                )
            if not prov.get("repository") or not prov.get("source_commit"):
                errors.append("release-provenance.json missing required repository or source_commit fields")
            checks["provenance_commit"] = prov.get("source_commit")
        except Exception as exc:
            errors.append(f"Failed to parse release-provenance.json: {exc}")
    else:
        errors.append("Missing required provenance file: release-provenance.json")

    # 5. Optional Ed25519 detached signature or Sigstore bundle verification
    sig_path = release_dir / "SHA256SUMS.txt.sig"
    sigstore_path = release_dir / "SHA256SUMS.txt.sigstore.json"
    if ed25519_public_key_b64 is not None:
        if not sig_path.is_file():
            errors.append("Missing detached Ed25519 signature file: SHA256SUMS.txt.sig")
        else:
            try:
                pub = Ed25519PublicKey.from_public_bytes(base64.b64decode(ed25519_public_key_b64))
                sig_bytes = base64.b64decode(sig_path.read_text(encoding="utf-8").strip())
                pub.verify(sig_bytes, sums_path.read_bytes())
                checks["ed25519_signature"] = "VERIFIED"
            except (InvalidSignature, Exception):
                errors.append("Invalid Ed25519 signature on SHA256SUMS.txt")
    elif require_signature and not (sig_path.is_file() or sigstore_path.is_file()):
        errors.append("Signature required but neither SHA256SUMS.txt.sigstore.json nor SHA256SUMS.txt.sig found")

    return {
        "verified": len(errors) == 0,
        "errors": errors,
        "checks": checks,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="ForensicNexus Offline Release Verification Tool")
    parser.add_argument("--dir", required=True, type=Path, help="Path to staged or downloaded release directory")
    parser.add_argument("--expected-version", default=None, help="Expected release version (e.g. v0.1.0-alpha)")
    parser.add_argument("--expected-commit", default=None, help="Expected full 40-char Git commit SHA")
    parser.add_argument("--require-signature", action="store_true", help="Fail if no signature bundle is present")
    parser.add_argument("--ed25519-pubkey-b64", default=None, help="Base64 raw Ed25519 public key to verify SHA256SUMS.txt.sig")
    parser.add_argument("--json", action="store_true", help="Emit machine-readable JSON result")
    args = parser.parse_args()

    result = verify_release_dir(
        args.dir,
        expected_version=args.expected_version,
        expected_commit=args.expected_commit,
        require_signature=args.require_signature,
        ed25519_public_key_b64=args.ed25519_pubkey_b64,
    )
    if args.json:
        print(json.dumps(result, indent=2))
    elif result["verified"]:
        print(f"RELEASE VERIFIED: {result['checks']}")
    else:
        print("RELEASE VERIFICATION FAILED:", file=sys.stderr)
        for err in result["errors"]:
            print(f"  - {err}", file=sys.stderr)
    return 0 if result["verified"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
