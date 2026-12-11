#!/usr/bin/env python3
"""
ForensicNexus Release Verification, Cryptographic Authenticity & Classification Gate Tool.

Enforces:
- Strict full-string SemVer release tag validation & classification (alpha / beta / rc / production)
- Canonical validation-register gate enforcement:
  - Rejects duplicate gate IDs, missing mandatory gates, invalid statuses, stale evidence,
    mismatched source commits (when strict), and missing independent approvals for non-alpha releases
- Hardened SHA256SUMS.txt verification (rejects duplicates, path traversal, absolute paths, symlinks)
- CycloneDX 1.4/1.5/1.6 structural schema validation for application and container SBOMs
- Container archive SHA-256 & published registry digest binding verification
- Real cryptographic signature verification (Ed25519 or Sigstore Cosign via `cosign verify-blob`):
  - Fails closed whenever `--require-signature` is set and cryptographic verification fails or
    verification tooling (`cosign`) is unavailable. Never returns `verified=True` on mere bundle presence.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

SEMVER_TAG_RE = re.compile(
    r"^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(?:(alpha|beta|rc)(?:\.([1-9]\d*))?|([1-9]\d*)))?$"
)
SHA256_HEX_RE = re.compile(r"^[0-9a-f]{64}$")
DIGEST_RE = re.compile(r"^sha256:[0-9a-f]{64}$")
COMMIT_SHA_RE = re.compile(r"^[0-9a-f]{40}$")

CANONICAL_GATES: frozenset[str] = frozenset(f"G-{i:02d}" for i in range(1, 25))
ALPHA_REQUIRED_GATES: frozenset[str] = frozenset(
    {
        "G-01", "G-02", "G-03", "G-05", "G-07", "G-08", "G-12",
        "G-17", "G-18", "G-19", "G-20", "G-21", "G-22",
    }
)
VALID_GATE_STATUSES: frozenset[str] = frozenset(
    {"PASSED", "PARTIAL", "BLOCKED", "FAILED", "PENDING INDEPENDENT REVIEW", "NOT EXECUTED"}
)
MANDATORY_CONTAINER_IMAGES: tuple[str, ...] = (
    "forensic-nexus-api",
    "forensic-nexus-web",
    "forensic-nexus-worker",
    "forensic-nexus-forensics",
)


def validate_release_version(version_tag: str) -> tuple[str, str]:
    """Validate strict full-string SemVer release tag and return (tag, classification)."""
    m = SEMVER_TAG_RE.fullmatch(version_tag)
    if not m:
        raise ValueError(
            f"Invalid release version_tag {version_tag!r}: must match SemVer "
            "(e.g. v0.1.0-alpha, v0.1.0-1, v0.2.0-beta.1, v1.0.0-rc.1, v1.0.0)"
        )
    pre = m.group(4)
    numeric_pre = m.group(6)
    if numeric_pre is not None:
        if int(numeric_pre) > 65535:
            raise ValueError(
                f"Invalid numeric pre-release in {version_tag!r}: WiX MSI requires <= 65535"
            )
        return version_tag, "alpha"
    classification = pre if pre in ("alpha", "beta", "rc") else "production"
    return version_tag, classification


def enforce_release_acceptance_gates(
    register_path: Path,
    version_tag: str,
    *,
    expected_commit: str | None = None,
    require_commit_match: bool = False,
    max_evidence_age_days: int = 30,
) -> list[str]:
    """
    Validate canonical validation-register structure, freshness, commit binding, and
    classification-specific acceptance gates. Fails closed on any anomaly.
    """
    _, classification = validate_release_version(version_tag)
    if not register_path.is_file():
        return [f"Missing canonical validation register: {register_path}"]

    try:
        reg = json.loads(register_path.read_text(encoding="utf-8"))
    except Exception as exc:
        return [f"Malformed validation register JSON: {exc}"]

    if not isinstance(reg, dict):
        return ["Validation register root must be a JSON object"]

    failures: list[str] = []

    # 1. Check freshness of validated_at timestamp
    validated_at_raw = reg.get("validated_at")
    if not isinstance(validated_at_raw, str):
        failures.append("Validation register missing 'validated_at' ISO-8601 timestamp")
    else:
        try:
            ts = datetime.fromisoformat(validated_at_raw.replace("Z", "+00:00"))
            age = datetime.now(timezone.utc) - ts
            if age > timedelta(days=max_evidence_age_days):
                failures.append(
                    f"Stale validation evidence: validated_at={validated_at_raw} is older than {max_evidence_age_days} days"
                )
        except ValueError:
            failures.append(f"Invalid 'validated_at' timestamp in validation register: {validated_at_raw!r}")

    # 2. Check source commit binding
    reg_commit = str(reg.get("reference_commit", ""))
    if not COMMIT_SHA_RE.fullmatch(reg_commit):
        failures.append(f"Invalid or missing 40-char reference_commit in validation register: {reg_commit!r}")
    elif require_commit_match and expected_commit and reg_commit != expected_commit:
        failures.append(
            f"Validation register commit mismatch: register has {reg_commit!r}, release commit is {expected_commit!r}"
        )

    # 3. Validate gate inventory (no duplicates, no missing canonical gates, valid statuses)
    raw_gates = reg.get("release_gates")
    if not isinstance(raw_gates, list) or not raw_gates:
        return failures + ["Validation register contains zero release_gates"]

    gates: dict[str, dict[str, Any]] = {}
    for entry in raw_gates:
        if not isinstance(entry, dict) or "id" not in entry or "status" not in entry:
            failures.append(f"Malformed gate entry in validation register: {entry!r}")
            continue
        gid = str(entry["id"])
        status = str(entry["status"])
        if gid in gates:
            failures.append(f"Duplicate gate identifier in validation register: {gid!r}")
            continue
        if status not in VALID_GATE_STATUSES:
            failures.append(f"Invalid gate status {status!r} for gate {gid!r}")
        gates[gid] = entry

    missing_canonical = sorted(CANONICAL_GATES - set(gates.keys()))
    if missing_canonical:
        failures.append(f"Missing mandatory canonical gate(s) from validation register: {missing_canonical}")

    # 4. Enforce classification-specific acceptance criteria
    if classification == "alpha":
        for gid in sorted(ALPHA_REQUIRED_GATES):
            entry = gates.get(gid)
            if entry is None or entry.get("status") != "PASSED":
                st = entry.get("status") if entry else "MISSING"
                failures.append(f"Alpha prerequisite gate {gid} is {st} (must be PASSED)")
    else:
        for gid in sorted(CANONICAL_GATES):
            entry = gates.get(gid)
            st = entry.get("status") if entry else "MISSING"
            if st != "PASSED":
                failures.append(
                    f"Gate {gid} is {st}; cannot publish {classification!r} release ({version_tag}) until PASSED"
                )
        g11 = gates.get("G-11", {})
        if str(g11.get("independent_review", "")) != "Approved":
            failures.append(
                f"Independent human acceptance (G-11) is {g11.get('independent_review')!r}; must be 'Approved' for {classification!r}"
            )

    return failures


def validate_cyclonedx_sbom(sbom_path: Path, *, expected_version: str | None = None) -> tuple[int, list[str]]:
    """Validate CycloneDX 1.4/1.5/1.6 structural schema and return (component_count, errors)."""
    errors: list[str] = []
    if not sbom_path.is_file() or os.path.islink(sbom_path):
        return 0, [f"Missing or symlinked SBOM file: {sbom_path.name}"]
    try:
        sbom = json.loads(sbom_path.read_text(encoding="utf-8"))
    except Exception as exc:
        return 0, [f"Failed to parse SBOM {sbom_path.name}: {exc}"]

    if not isinstance(sbom, dict):
        return 0, [f"SBOM {sbom_path.name} root must be a JSON object"]
    if sbom.get("bomFormat") != "CycloneDX":
        errors.append(f"SBOM {sbom_path.name} has invalid bomFormat={sbom.get('bomFormat')!r}")
    if str(sbom.get("specVersion", "")) not in ("1.4", "1.5", "1.6"):
        errors.append(f"SBOM {sbom_path.name} has unsupported specVersion={sbom.get('specVersion')!r}")

    meta = sbom.get("metadata")
    if not isinstance(meta, dict) or not isinstance(meta.get("component"), dict):
        errors.append(f"SBOM {sbom_path.name} missing metadata.component")
    else:
        comp = meta["component"]
        if not comp.get("name"):
            errors.append(f"SBOM {sbom_path.name} missing metadata.component.name")
        if expected_version is not None:
            sbom_ver = str(comp.get("version", ""))
            if sbom_ver != expected_version.lstrip("v"):
                errors.append(
                    f"SBOM version mismatch in {sbom_path.name}: expected {expected_version.lstrip('v')!r}, got {sbom_ver!r}"
                )

    components = sbom.get("components")
    if not isinstance(components, list) or len(components) == 0:
        errors.append(f"SBOM {sbom_path.name} contains zero components")
        return 0, errors

    for idx, c in enumerate(components):
        if not isinstance(c, dict) or not c.get("name") or not c.get("type"):
            errors.append(f"SBOM {sbom_path.name} component[{idx}] missing required 'name' or 'type'")
            break
    return len(components), errors


def validate_vulnerability_exceptions(exceptions_path: Path) -> tuple[dict[str, dict[str, Any]], list[str]]:
    """Validate vulnerability exception policy JSON and reject any expired or incomplete exception."""
    errors: list[str] = []
    valid_map: dict[str, dict[str, Any]] = {}
    if not exceptions_path.is_file():
        return valid_map, [f"Missing vulnerability exceptions policy file: {exceptions_path}"]
    try:
        data = json.loads(exceptions_path.read_text(encoding="utf-8"))
    except Exception as exc:
        return valid_map, [f"Malformed vulnerability exceptions JSON: {exc}"]

    raw = data.get("exceptions")
    if not isinstance(raw, list):
        return valid_map, ["vulnerability-exceptions.json must contain an 'exceptions' list"]

    required_fields = (
        "cve_id", "component", "severity", "exploitability_assessment",
        "compensating_controls", "owner", "expires_at", "remediation_plan",
    )
    now = datetime.now(timezone.utc)
    for idx, exc in enumerate(raw):
        if not isinstance(exc, dict):
            errors.append(f"Exception[{idx}] must be a JSON object")
            continue
        missing = [f for f in required_fields if not exc.get(f)]
        if missing:
            errors.append(f"Exception[{idx}] ({exc.get('cve_id', 'unknown')}) missing required fields: {missing}")
            continue
        try:
            exp = datetime.fromisoformat(str(exc["expires_at"]).replace("Z", "+00:00"))
        except ValueError:
            errors.append(f"Exception {exc['cve_id']!r} has invalid ISO-8601 expires_at: {exc['expires_at']!r}")
            continue
        if exp <= now:
            errors.append(f"Expired vulnerability exception rejected: {exc['cve_id']} (expired {exc['expires_at']})")
            continue
        valid_map[str(exc["cve_id"])] = exc
    return valid_map, errors


def evaluate_trivy_report(report_path: Path, exceptions_path: Path | None = None) -> list[str]:
    """
    Fail closed on malformed Trivy JSON reports, any unapproved fixable CRITICAL/HIGH CVE,
    or any unapproved unfixed CRITICAL CVE.
    """
    if not report_path.is_file():
        return [f"Missing Trivy vulnerability report: {report_path}"]
    try:
        report = json.loads(report_path.read_text(encoding="utf-8"))
    except Exception as exc:
        return [f"Malformed Trivy JSON report {report_path.name}: {exc}"]
    if not isinstance(report, dict) or "Results" not in report:
        return [f"Invalid Trivy report schema in {report_path.name}: missing 'Results'"]

    approved: dict[str, dict[str, Any]] = {}
    errors: list[str] = []
    if exceptions_path is not None:
        approved, exc_errs = validate_vulnerability_exceptions(exceptions_path)
        errors.extend(exc_errs)

    for res in report.get("Results") or []:
        for vuln in res.get("Vulnerabilities") or []:
            cve = str(vuln.get("VulnerabilityID", "UNKNOWN"))
            sev = str(vuln.get("Severity", "")).upper()
            pkg = str(vuln.get("PkgName", "unknown"))
            fixed = bool(vuln.get("FixedVersion"))
            if sev == "CRITICAL" and cve not in approved:
                status = "fixable" if fixed else "unfixed"
                errors.append(f"Blocking {status} CRITICAL vulnerability in {pkg}: {cve} (no active approved exception)")
            elif sev == "HIGH" and fixed and cve not in approved:
                errors.append(f"Blocking fixable HIGH vulnerability in {pkg}: {cve} (no active approved exception)")
    return errors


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
        if not SHA256_HEX_RE.fullmatch(digest):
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


def _verify_cosign_blob(
    *,
    blob_path: Path,
    bundle_path: Path,
    expected_identity: str,
    expected_issuer: str,
) -> tuple[bool, str]:
    """Invoke `cosign verify-blob` without shell interpolation. Fails closed if cosign is unavailable."""
    cmd = [
        "cosign",
        "verify-blob",
        "--bundle",
        str(bundle_path),
        "--certificate-identity",
        expected_identity,
        "--certificate-oidc-issuer",
        expected_issuer,
        str(blob_path),
    ]
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, check=False, shell=False, timeout=60)
    except FileNotFoundError:
        return False, "cosign binary is not installed; cannot cryptographically verify Sigstore bundle (fail closed)"
    except Exception as exc:
        return False, f"cosign verify-blob execution error: {exc}"
    if proc.returncode != 0:
        detail = (proc.stderr or proc.stdout or "unknown error").strip()
        return False, f"Sigstore Cosign signature verification failed: {detail}"
    return True, "COSIGN_VERIFIED"


def verify_release_dir(
    release_dir: Path,
    *,
    expected_version: str | None = None,
    expected_commit: str | None = None,
    require_signature: bool = False,
    ed25519_public_key_b64: str | None = None,
    expected_cert_identity: str | None = None,
    expected_oidc_issuer: str = "https://token.actions.githubusercontent.com",
    expected_image_digests: dict[str, str] | None = None,
    expected_archive_hashes: dict[str, str] | None = None,
    require_container_sboms: bool = False,
    require_all_container_digests: bool = False,
    allow_unexpected_files: bool = False,
) -> dict[str, Any]:
    errors: list[str] = []
    checks: dict[str, Any] = {
        "checksum_verification": "NOT_RUN",
        "signature_verification": "NOT_VERIFIED",
        "provenance_verification": "NOT_RUN",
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
    checks["checksum_verification"] = (
        "PASSED" if len(verified_files) == len(expected_sums) and len(expected_sums) > 0 else "FAILED"
    )

    # 2. Detect unexpected artefacts in release_dir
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

    # 3. Validate Application CycloneDX SBOM & optional Container SBOMs (must be authenticated in SHA256SUMS.txt)
    if "sbom.cdx.json" not in expected_sums:
        errors.append("Mandatory application SBOM 'sbom.cdx.json' is not listed in SHA256SUMS.txt")
    if "release-provenance.json" not in expected_sums:
        errors.append("Mandatory provenance file 'release-provenance.json' is not listed in SHA256SUMS.txt")
    sbom_count, sbom_errs = validate_cyclonedx_sbom(release_dir / "sbom.cdx.json", expected_version=expected_version)
    errors.extend(sbom_errs)
    checks["sbom_components"] = sbom_count

    if require_container_sboms:
        container_sbom_counts: dict[str, int] = {}
        for img in MANDATORY_CONTAINER_IMAGES:
            fname = f"sbom-container-{img}.cdx.json"
            if fname not in expected_sums:
                errors.append(f"Mandatory container SBOM not listed in SHA256SUMS.txt: {fname}")
            cnt, c_errs = validate_cyclonedx_sbom(release_dir / fname)
            errors.extend(c_errs)
            container_sbom_counts[img] = cnt
        checks["container_sbom_components"] = container_sbom_counts

    # 4. Validate release-provenance.json, container archive hashes & published digests
    prov_path = release_dir / "release-provenance.json"
    prov_errs: list[str] = []
    if prov_path.is_file() and not os.path.islink(prov_path):
        try:
            prov = json.loads(prov_path.read_text(encoding="utf-8"))
            if expected_version and prov.get("release_version") != expected_version:
                prov_errs.append(
                    f"Provenance release_version mismatch: expected {expected_version!r}, got {prov.get('release_version')!r}"
                )
            if expected_commit and prov.get("source_commit") != expected_commit:
                prov_errs.append(
                    f"Provenance source_commit mismatch: expected {expected_commit!r}, got {prov.get('source_commit')!r}"
                )
            if not prov.get("repository") or not prov.get("source_commit"):
                prov_errs.append("release-provenance.json missing required repository or source_commit fields")
            checks["provenance_commit"] = prov.get("source_commit")

            recorded_archives = prov.get("container_archives")
            if recorded_archives is not None:
                if not isinstance(recorded_archives, dict):
                    prov_errs.append("Provenance container_archives must be a mapping of image name to SHA-256 hex")
                else:
                    for img, hval in recorded_archives.items():
                        if not SHA256_HEX_RE.fullmatch(str(hval)):
                            prov_errs.append(f"Invalid container archive SHA-256 for {img!r}: {hval!r}")
            if expected_archive_hashes:
                rec_a = recorded_archives if isinstance(recorded_archives, dict) else {}
                for img, exp_h in expected_archive_hashes.items():
                    if rec_a.get(img) != exp_h:
                        prov_errs.append(
                            f"Container archive SHA-256 mismatch for {img!r}: expected {exp_h!r}, got {rec_a.get(img)!r}"
                        )

            recorded_digests = prov.get("container_digests")
            if recorded_digests is not None:
                if not isinstance(recorded_digests, dict):
                    prov_errs.append("Provenance container_digests must be an object mapping image name to sha256 digest")
                else:
                    for img, dig in recorded_digests.items():
                        if not DIGEST_RE.fullmatch(str(dig)):
                            prov_errs.append(f"Invalid container digest format for {img!r}: {dig!r}")
            if expected_image_digests:
                rec_d = recorded_digests if isinstance(recorded_digests, dict) else {}
                for img, exp_dig in expected_image_digests.items():
                    if rec_d.get(img) != exp_dig:
                        prov_errs.append(
                            f"Container digest mismatch for {img!r}: expected {exp_dig!r}, got {rec_d.get(img)!r}"
                        )
            if require_all_container_digests:
                rec_d = recorded_digests if isinstance(recorded_digests, dict) else {}
                missing_imgs = [img for img in MANDATORY_CONTAINER_IMAGES if not DIGEST_RE.fullmatch(str(rec_d.get(img, "")))]
                if missing_imgs:
                    prov_errs.append(f"Incomplete container release set; missing valid digests for: {missing_imgs}")
        except Exception as exc:
            prov_errs.append(f"Failed to parse release-provenance.json: {exc}")
    else:
        prov_errs.append("Missing required provenance file: release-provenance.json")

    errors.extend(prov_errs)
    checks["provenance_verification"] = "PASSED" if not prov_errs else "FAILED"

    # 5. Cryptographic signature authenticity (strictly fail-closed when required)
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
    elif require_signature:
        if not sigstore_path.is_file() or os.path.islink(sigstore_path):
            errors.append("Signature required but SHA256SUMS.txt.sigstore.json not found (and no Ed25519 key supplied)")
            checks["signature_verification"] = "MISSING"
        elif not expected_cert_identity:
            errors.append("Sigstore verification requires --expected-cert-identity (fail closed)")
            checks["signature_verification"] = "FAILED"
        else:
            ok, msg = _verify_cosign_blob(
                blob_path=sums_path,
                bundle_path=sigstore_path,
                expected_identity=expected_cert_identity,
                expected_issuer=expected_oidc_issuer,
            )
            if ok:
                checks["signature_verification"] = "SIGSTORE_COSIGN_VERIFIED"
            else:
                errors.append(msg)
                checks["signature_verification"] = "FAILED"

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
    parser.add_argument("--require-signature", action="store_true", help="Require real cryptographic signature verification (fail closed)")
    parser.add_argument("--ed25519-pubkey-b64", default=None, help="Base64 raw Ed25519 public key to verify SHA256SUMS.txt.sig")
    parser.add_argument("--expected-cert-identity", default=None, help="Exact Sigstore OIDC certificate identity URL")
    parser.add_argument("--expected-oidc-issuer", default="https://token.actions.githubusercontent.com", help="Expected Sigstore OIDC issuer URL")
    parser.add_argument("--require-container-sboms", action="store_true", help="Require all 4 mandatory container CycloneDX SBOMs")
    parser.add_argument("--require-all-container-digests", action="store_true", help="Require all 4 container digests in provenance")
    parser.add_argument("--evaluate-trivy", type=Path, default=None, help="Evaluate a Trivy JSON report against vulnerability-exceptions.json")
    parser.add_argument("--exceptions", type=Path, default=None, help="Path to vulnerability-exceptions.json policy")
    parser.add_argument("--check-gates", type=Path, default=None, help="Path to validation-register.json to enforce release classification gates")
    parser.add_argument("--require-commit-match", action="store_true", help="Require validation register reference_commit to match --expected-commit")
    parser.add_argument("--validate-version-only", action="store_true", help="Validate --expected-version (and optional --check-gates) without scanning a directory")
    parser.add_argument("--json", action="store_true", help="Emit machine-readable JSON result")
    args = parser.parse_args()

    errors: list[str] = []
    result: dict[str, Any] = {"verified": True, "errors": [], "checks": {}}

    if args.evaluate_trivy is not None:
        trivy_errs = evaluate_trivy_report(args.evaluate_trivy, args.exceptions)
        result = {"verified": len(trivy_errs) == 0, "errors": trivy_errs, "checks": {"trivy_report": str(args.evaluate_trivy)}}
    elif args.validate_version_only:
        if not args.expected_version:
            errors.append("--expected-version is required with --validate-version-only")
        else:
            try:
                tag, cls = validate_release_version(args.expected_version)
                result["checks"]["version_tag"] = tag
                result["checks"]["release_classification"] = cls
                if args.check_gates is not None:
                    errors.extend(
                        enforce_release_acceptance_gates(
                            args.check_gates,
                            tag,
                            expected_commit=args.expected_commit,
                            require_commit_match=args.require_commit_match,
                        )
                    )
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
            expected_cert_identity=args.expected_cert_identity,
            expected_oidc_issuer=args.expected_oidc_issuer,
            require_container_sboms=args.require_container_sboms,
            require_all_container_digests=args.require_all_container_digests,
        )
        if args.check_gates is not None and args.expected_version:
            gate_errs = enforce_release_acceptance_gates(
                args.check_gates,
                args.expected_version,
                expected_commit=args.expected_commit,
                require_commit_match=args.require_commit_match,
            )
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
