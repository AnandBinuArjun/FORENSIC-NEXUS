#!/usr/bin/env python3
"""
ForensicNexus Release Verification & Classification Gate Enforcement Tool.

Supports:
- Strict semantic version validation & release classification (alpha / beta / rc / production)
- Canonical validation-register gate enforcement (fails closed if a non-alpha release is
  requested while mandatory production gates are PARTIAL, BLOCKED, or PENDING)
- Hardened SHA256SUMS.txt verification:
  - Rejects duplicate entries, absolute paths, path traversal ('..', '/', '\\'), and symlinks
  - Detects missing artefacts, modified artefacts, and unexpected extra files
- CycloneDX 1.5 SBOM schema, version, and component verification
- Release provenance verification (source commit, version, repository, container image digests)
- Explicit separation of checksum verification from cryptographic signature verification

Returns exit code 0 on PASS, 1 on FAIL, with optional --json machine-readable output.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import re
import sys
from pathlib import Path
from typing import Any

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

SEMVER_TAG_RE = re.compile(
    r"^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(alpha|beta|rc)(?:\.([1-9]\d*))?)?$"
)
SHA256_HEX_RE = re.compile(r"^[0-9a-f]{64}$")
DIGEST_RE = re.compile(r"^sha256:[0-9a-f]{64}$")

ALPHA_REQUIRED_GATES = {
    "G-01", "G-02", "G-03", "G-05", "G-07", "G-08", "G-12",
    "G-17", "G-18", "G-19", "G-20", "G-21", "G-22",
}


def validate_release_version(version_tag: str) -> tuple[str, str]:
    """
    Validate strict SemVer release tag (rejecting shell metacharacters, path separators,
    whitespace, or malformed tags). Returns (normalized_tag, classification).
    """
    m = SEMVER_TAG_RE.match(version_tag)
    if not m:
        raise ValueError(
            f"Invalid release version_tag {version_tag!r}: must match SemVer "
            "(e.g. v0.1.0-alpha, v0.2.0-beta.1, v1.0.0-rc.1, v1.0.0)"
        )
    pre = m.group(4)
    classification = pre if pre in ("alpha", "beta", "rc") else "production"
    return version_tag, classification


def enforce_release_acceptance_gates(register_path: Path, version_tag: str) -> list[str]:
    """
    Enforce canonical validation-register release acceptance gates for the requested version.
    Alpha pre-releases require core security/integrity gates; Beta/RC/Production fail closed
    unless ALL documented release gates have status == 'PASSED'.
    """
    _, classification = validate_release_version(version_tag)
    if not register_path.is_file():
        return [f"Missing canonical validation register: {register_path}"]

    reg = json.loads(register_path.read_text(encoding="utf-8"))
    gates = {str(g["id"]): str(g["status"]) for g in reg.get("release_gates", []) if isinstance(g, dict)}
    if not gates:
        return ["Validation register contains zero release_gates"]

    failures: list[str] = []
    if classification == "alpha":
        for gid in sorted(ALPHA_REQUIRED_GATES):
            status = gates.get(gid, "MISSING")
            if status != "PASSED":
                failures.append(f"Alpha prerequisite gate {gid} is {status} (must be PASSED)")
    else:
        for gid, status in sorted(gates.items()):
            if status != "PASSED":
                failures.append(
                    f"Gate {gid} is {status}; cannot publish {classification!r} release ({version_tag}) until PASSED"
                )
    return failures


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
        if not SHA256_HEX_RE.match(digest):
            raise ValueError(f"Invalid SHA-256 digest in SHA256SUMS: {digest!r}")
        if (
            not filename
            or "\x00" in filename
            or "/" in filename
            or "\\" in filename
            or ".." in filename
            or Path(filename).is_absolute()
        ):
            raise ValueError(f"Unsafe or non-flat path rejected in SHA256SUMS: {filename!r}")
        if filename in entries:
            raise ValueError(f"Duplicate manifest entry rejected in SHA256SUMS: {filename!r}")
        entries[filename] = digest
    return entries


def verify_release_dir(
    release_dir: Path,
    *,
    expected_version: str | None = None,
    expected_commit: str | None = None,
    require_signature: bool = False,
    ed25519_public_key_b64: str | None = None,
    expected_image_digests: dict[str, str] | None = None,
    allow_unexpected_files: bool = False,
) -> dict[str, Any]:
    errors: list[str] = []
    checks: dict[str, Any] = {
        "checksum_verification": "NOT_RUN",
        "signature_verification": "NOT_VERIFIED",
        "authenticity_note": (
            "SHA-256 checksums verify file integrity only; publisher authenticity requires "
            "cryptographic signature verification (Sigstore Cosign or pinned Ed25519 key)."
        ),
    }

    if expected_version:
        try:
            validate_release_version(expected_version)
        except ValueError as exc:
            errors.append(str(exc))

    if not release_dir.is_dir():
        return {"verified": False, "errors": [f"Release directory not found: {release_dir}"], "checks": checks}

    base_str = os.path.realpath(str(release_dir))
    base_prefix = base_str + os.sep

    sums_path = release_dir / "SHA256SUMS.txt"
    if not sums_path.is_file() or os.path.islink(sums_path):
        return {"verified": False, "errors": ["Missing or symlinked SHA256SUMS.txt manifest"], "checks": checks}

    try:
        expected_sums = parse_sha256sums(sums_path)
    except ValueError as exc:
        return {"verified": False, "errors": [str(exc)], "checks": checks}

    if not expected_sums:
        errors.append("SHA256SUMS.txt contains zero entries")

    # 1. Verify every listed artefact is contained, non-symlink, exists, and matches SHA-256
    verified_files: list[str] = []
    for rel_name, expected_digest in expected_sums.items():
        candidate = os.path.normpath(os.path.join(base_str, rel_name))
        if not candidate.startswith(base_prefix):
            errors.append(f"Manifest entry escapes release directory: {rel_name!r}")
            continue
        if os.path.islink(candidate):
            errors.append(f"Symbolic link rejected in release artefact: {rel_name!r}")
            continue
        target = Path(candidate)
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
    checks["checksum_verification"] = "PASSED" if len(verified_files) == len(expected_sums) and expected_sums else "FAILED"

    # 2. Detect unexpected artefacts in release_dir (excluding SHA256SUMS.txt & signature sidecars)
    allowed_sidecars = {
        "SHA256SUMS.txt",
        "SHA256SUMS.txt.sigstore.json",
        "SHA256SUMS.txt.sig",
    }
    if not allow_unexpected_files:
        actual_names = {p.name for p in release_dir.iterdir() if p.is_file() or p.is_symlink()}
        unexpected = sorted(actual_names - set(expected_sums.keys()) - allowed_sidecars)
        if unexpected:
            errors.append(f"Unexpected unverified artefact(s) in release directory: {unexpected}")

    # 3. Validate CycloneDX SBOM
    sbom_path = release_dir / "sbom.cdx.json"
    if sbom_path.is_file() and not os.path.islink(sbom_path):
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

    # 4. Validate release-provenance.json & optional container image digests
    prov_path = release_dir / "release-provenance.json"
    if prov_path.is_file() and not os.path.islink(prov_path):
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

            recorded_digests = prov.get("container_digests")
            if recorded_digests is not None:
                if not isinstance(recorded_digests, dict):
                    errors.append("Provenance container_digests must be an object mapping image name to sha256 digest")
                else:
                    for img, dig in recorded_digests.items():
                        if not DIGEST_RE.match(str(dig)):
                            errors.append(f"Invalid container digest format for {img!r}: {dig!r}")
            if expected_image_digests:
                rec = recorded_digests if isinstance(recorded_digests, dict) else {}
                for img, exp_dig in expected_image_digests.items():
                    actual_dig = rec.get(img)
                    if actual_dig != exp_dig:
                        errors.append(
                            f"Container digest mismatch for {img!r}: expected {exp_dig!r}, got {actual_dig!r}"
                        )
        except Exception as exc:
            errors.append(f"Failed to parse release-provenance.json: {exc}")
    else:
        errors.append("Missing required provenance file: release-provenance.json")

    # 5. Cryptographic signature verification (strictly distinguished from checksums)
    sig_path = release_dir / "SHA256SUMS.txt.sig"
    sigstore_path = release_dir / "SHA256SUMS.txt.sigstore.json"
    if ed25519_public_key_b64 is not None:
        if not sig_path.is_file() or os.path.islink(sig_path):
            errors.append("Missing detached Ed25519 signature file: SHA256SUMS.txt.sig")
            checks["signature_verification"] = "FAILED"
        else:
            try:
                pub = Ed25519PublicKey.from_public_bytes(base64.b64decode(ed25519_public_key_b64))
                sig_bytes = base64.b64decode(sig_path.read_text(encoding="utf-8").strip())
                pub.verify(sig_bytes, sums_path.read_bytes())
                checks["signature_verification"] = "ED25519_VERIFIED"
            except (InvalidSignature, Exception):
                errors.append("Invalid Ed25519 signature on SHA256SUMS.txt")
                checks["signature_verification"] = "FAILED"
    elif sigstore_path.is_file() and not os.path.islink(sigstore_path):
        try:
            bundle = json.loads(sigstore_path.read_text(encoding="utf-8"))
            if not isinstance(bundle, dict) or "mediaType" not in bundle:
                errors.append("Malformed Sigstore bundle in SHA256SUMS.txt.sigstore.json")
                checks["signature_verification"] = "FAILED"
            else:
                checks["signature_verification"] = "SIGSTORE_BUNDLE_PRESENT_RUN_COSIGN_VERIFY_BLOB"
        except Exception as exc:
            errors.append(f"Failed to parse Sigstore bundle: {exc}")
            checks["signature_verification"] = "FAILED"
    elif require_signature:
        errors.append("Signature required but neither SHA256SUMS.txt.sigstore.json nor SHA256SUMS.txt.sig found")
        checks["signature_verification"] = "MISSING"

    return {
        "verified": len(errors) == 0,
        "errors": errors,
        "checks": checks,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="ForensicNexus Release Verification & Gate Enforcement Tool")
    parser.add_argument("--dir", type=Path, default=None, help="Path to staged or downloaded release directory")
    parser.add_argument("--expected-version", default=None, help="Expected SemVer release tag (e.g. v0.1.0-alpha)")
    parser.add_argument("--expected-commit", default=None, help="Expected full 40-char Git commit SHA")
    parser.add_argument("--require-signature", action="store_true", help="Fail if no signature bundle is present")
    parser.add_argument("--ed25519-pubkey-b64", default=None, help="Base64 raw Ed25519 public key to verify SHA256SUMS.txt.sig")
    parser.add_argument("--check-gates", type=Path, default=None, help="Path to validation-register.json to enforce release classification gates")
    parser.add_argument("--validate-version-only", action="store_true", help="Validate --expected-version (and optional --check-gates) without scanning a directory")
    parser.add_argument("--json", action="store_true", help="Emit machine-readable JSON result")
    args = parser.parse_args()

    errors: list[str] = []
    result: dict[str, Any] = {"verified": True, "errors": [], "checks": {}}

    if args.validate_version_only:
        if not args.expected_version:
            errors.append("--expected-version is required with --validate-version-only")
        else:
            try:
                tag, cls = validate_release_version(args.expected_version)
                result["checks"]["version_tag"] = tag
                result["checks"]["release_classification"] = cls
                if args.check_gates is not None:
                    errors.extend(enforce_release_acceptance_gates(args.check_gates, tag))
            except ValueError as exc:
                errors.append(str(exc))
        result["verified"] = len(errors) == 0
        result["errors"] = errors
    else:
        if args.dir is None:
            print("--dir is required unless --validate-version-only is set", file=sys.stderr)
            return 2
        result = verify_release_dir(
            args.dir,
            expected_version=args.expected_version,
            expected_commit=args.expected_commit,
            require_signature=args.require_signature,
            ed25519_public_key_b64=args.ed25519_pubkey_b64,
        )
        if args.check_gates is not None and args.expected_version:
            gate_errs = enforce_release_acceptance_gates(args.check_gates, args.expected_version)
            if gate_errs:
                result["errors"].extend(gate_errs)
                result["verified"] = False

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
