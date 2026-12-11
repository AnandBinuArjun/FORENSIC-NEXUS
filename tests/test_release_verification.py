"""Supply-chain security & release verification negative regression tests (tools/verify_release.py & tools/generate_sbom.py)."""

from __future__ import annotations

import base64
import hashlib
import json
import sys
from pathlib import Path

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))

from generate_sbom import build_sbom  # noqa: E402
from verify_release import (  # noqa: E402
    enforce_release_acceptance_gates,
    evaluate_trivy_report,
    parse_sha256sums,
    validate_release_version,
    validate_vulnerability_exceptions,
    verify_release_dir,
)


def _create_valid_release_dir(tmp_path: Path) -> tuple[Path, str, str]:
    """Create a complete, deterministic signed release directory and return (dir, pub_b64, wrong_pub_b64)."""
    commit = "571742cfbb1d2df078c531ec27dd00cf689f5bd1"
    version = "v0.1.0-alpha"

    sbom = build_sbom(ROOT, version="0.1.0-alpha")
    (tmp_path / "sbom.cdx.json").write_text(json.dumps(sbom, indent=2) + "\n", encoding="utf-8")

    prov = {
        "schema_version": "1.0.0",
        "repository": "AnandBinuArjun/FORENSIC-NEXUS",
        "source_commit": commit,
        "release_version": version,
        "workflow": "Staged Release Engineering & Provenance",
        "builder": "github-hosted-ubuntu-latest",
    }
    (tmp_path / "release-provenance.json").write_text(json.dumps(prov, indent=2) + "\n", encoding="utf-8")
    (tmp_path / "LICENSE").write_text("Apache License 2.0\n", encoding="utf-8")

    files = ["sbom.cdx.json", "release-provenance.json", "LICENSE"]
    sums_lines = [
        f"{hashlib.sha256((tmp_path / f).read_bytes()).hexdigest()}  {f}"
        for f in files
    ]
    sums_bytes = ("\n".join(sums_lines) + "\n").encode("utf-8")
    (tmp_path / "SHA256SUMS.txt").write_bytes(sums_bytes)

    priv = Ed25519PrivateKey.generate()
    wrong_priv = Ed25519PrivateKey.generate()
    sig_b64 = base64.b64encode(priv.sign(sums_bytes)).decode("ascii")
    (tmp_path / "SHA256SUMS.txt.sig").write_text(sig_b64 + "\n", encoding="utf-8")

    pub_b64 = base64.b64encode(priv.public_key().public_bytes(Encoding.Raw, PublicFormat.Raw)).decode("ascii")
    wrong_pub_b64 = base64.b64encode(wrong_priv.public_key().public_bytes(Encoding.Raw, PublicFormat.Raw)).decode("ascii")
    return tmp_path, pub_b64, wrong_pub_b64


def test_release_verifier_accepts_valid_signed_bundle(tmp_path: Path) -> None:
    rel_dir, pub_b64, _ = _create_valid_release_dir(tmp_path)
    res = verify_release_dir(
        rel_dir,
        expected_version="v0.1.0-alpha",
        expected_commit="571742cfbb1d2df078c531ec27dd00cf689f5bd1",
        ed25519_public_key_b64=pub_b64,
    )
    assert res["verified"] is True, res["errors"]
    assert res["checks"]["checksums_verified"] == 3
    assert res["checks"]["checksum_verification"] == "PASSED"
    assert res["checks"]["sbom_components"] >= 20
    assert res["checks"]["signature_verification"] == "ED25519_VERIFIED"


def test_release_verifier_rejects_modified_artefact(tmp_path: Path) -> None:
    rel_dir, pub_b64, _ = _create_valid_release_dir(tmp_path)
    (rel_dir / "LICENSE").write_text("Apache License 2.0 (TAMPERED)\n", encoding="utf-8")
    res = verify_release_dir(rel_dir, ed25519_public_key_b64=pub_b64)
    assert res["verified"] is False
    assert any("Checksum mismatch for LICENSE" in e for e in res["errors"])


def test_release_verifier_rejects_missing_and_unexpected_artefacts(tmp_path: Path) -> None:
    rel_dir, pub_b64, _ = _create_valid_release_dir(tmp_path)
    (rel_dir / "LICENSE").unlink()
    (rel_dir / "injected.bin").write_bytes(b"unexpected")
    res = verify_release_dir(rel_dir, ed25519_public_key_b64=pub_b64)
    assert res["verified"] is False
    assert any("Missing release artefact" in e for e in res["errors"])
    assert any("Unexpected unverified artefact" in e for e in res["errors"])


def test_release_verifier_rejects_wrong_signing_key_and_missing_signature(tmp_path: Path) -> None:
    rel_dir, _, wrong_pub_b64 = _create_valid_release_dir(tmp_path)
    res_wrong = verify_release_dir(rel_dir, ed25519_public_key_b64=wrong_pub_b64)
    assert res_wrong["verified"] is False
    assert any("Invalid Ed25519 signature" in e for e in res_wrong["errors"])

    (rel_dir / "SHA256SUMS.txt.sig").unlink()
    res_missing = verify_release_dir(rel_dir, require_signature=True)
    assert res_missing["verified"] is False
    assert any("Signature required" in e for e in res_missing["errors"])


def test_release_verifier_rejects_wrong_commit_and_version_mismatch(tmp_path: Path) -> None:
    rel_dir, pub_b64, _ = _create_valid_release_dir(tmp_path)
    res = verify_release_dir(
        rel_dir,
        expected_version="v1.0.0",
        expected_commit="0000000000000000000000000000000000000000",
        ed25519_public_key_b64=pub_b64,
    )
    assert res["verified"] is False
    assert any("SBOM version mismatch" in e for e in res["errors"])
    assert any("Provenance release_version mismatch" in e for e in res["errors"])
    assert any("Provenance source_commit mismatch" in e for e in res["errors"])


def test_sbom_generator_records_alpha_version_and_lockfile_digests() -> None:
    sbom = build_sbom(ROOT, version="0.1.0-alpha")
    assert sbom["bomFormat"] == "CycloneDX"
    assert sbom["specVersion"] == "1.5"
    assert sbom["metadata"]["component"]["version"] == "0.1.0-alpha"
    props = {p["name"]: p["value"] for p in sbom["metadata"]["properties"]}
    assert "forensicnexus:source_commit" in props
    assert "forensicnexus:lockfile_sha256:services/api/requirements.txt" in props
    assert "forensicnexus:lockfile_sha256:apps/web/package-lock.json" in props


def test_version_validator_rejects_workflow_injection_and_malformed_tags() -> None:
    """Phase 4: Reject shell metacharacters, command substitution, path traversal, and non-SemVer tags."""
    import pytest

    assert validate_release_version("v0.1.0-alpha") == ("v0.1.0-alpha", "alpha")
    assert validate_release_version("v0.2.0-beta.1") == ("v0.2.0-beta.1", "beta")
    assert validate_release_version("v1.0.0-rc.1") == ("v1.0.0-rc.1", "rc")
    assert validate_release_version("v1.0.0") == ("v1.0.0", "production")

    for bad in (
        "v0.1.0-alpha; rm -rf /",
        "v0.1.0-$(whoami)",
        "v0.1.0-alpha`id`",
        "../v0.1.0-alpha",
        "v0.1.0/alpha",
        "latest",
        "0.1.0-alpha",
    ):
        with pytest.raises(ValueError):
            validate_release_version(bad)


def test_release_acceptance_gates_allow_alpha_and_block_production() -> None:
    """Phase 10: Alpha passes core gates; production/beta fail closed while mandatory gates remain open."""
    reg = ROOT / "docs" / "validation" / "validation-register.json"
    alpha_errs = enforce_release_acceptance_gates(reg, "v0.1.0-alpha")
    assert alpha_errs == [], f"Unexpected alpha gate failures: {alpha_errs}"

    prod_errs = enforce_release_acceptance_gates(reg, "v1.0.0")
    assert len(prod_errs) >= 1
    assert any("G-15" in e or "G-11" in e for e in prod_errs)


def test_sha256sums_rejects_duplicates_path_traversal_and_absolute_paths(tmp_path: Path) -> None:
    """Phase 9: Reject duplicate manifest entries, '..', path separators, and absolute paths."""
    import pytest

    valid_hash = "a" * 64
    for content, expected_msg in [
        (f"{valid_hash}  LICENSE\n{valid_hash}  LICENSE\n", "Duplicate"),
        (f"{valid_hash}  ../secret.txt\n", "Unsafe"),
        (f"{valid_hash}  sub/file.txt\n", "Unsafe"),
        (f"{valid_hash}  /etc/passwd\n", "Unsafe"),
    ]:
        p = tmp_path / "SHA256SUMS.txt"
        p.write_text(content, encoding="utf-8")
        with pytest.raises(ValueError) as exc:
            parse_sha256sums(p)
        assert expected_msg in str(exc.value)


def test_release_verifier_detects_container_digest_substitution(tmp_path: Path) -> None:
    """Phase 9: Detect container image digest substitution in provenance metadata."""
    rel_dir, pub_b64, _ = _create_valid_release_dir(tmp_path)
    prov_path = rel_dir / "release-provenance.json"
    prov = json.loads(prov_path.read_text(encoding="utf-8"))
    real_digest = "sha256:" + ("1" * 64)
    wrong_digest = "sha256:" + ("2" * 64)
    prov["container_digests"] = {"forensic-nexus-api": wrong_digest}
    prov_path.write_text(json.dumps(prov, indent=2) + "\n", encoding="utf-8")

    # Recompute SHA256SUMS.txt so checksums pass, isolating digest substitution check
    files = ["sbom.cdx.json", "release-provenance.json", "LICENSE"]
    sums_lines = [f"{hashlib.sha256((rel_dir / f).read_bytes()).hexdigest()}  {f}" for f in files]
    (rel_dir / "SHA256SUMS.txt").write_text("\n".join(sums_lines) + "\n", encoding="utf-8")

    res = verify_release_dir(
        rel_dir,
        expected_version="v0.1.0-alpha",
        expected_image_digests={"forensic-nexus-api": real_digest},
    )
    assert res["verified"] is False
    assert any("Container digest mismatch" in e for e in res["errors"])


def test_fake_sigstore_bundle_fails_closed_when_signature_required(tmp_path: Path) -> None:
    """Requirement 3: A fake Sigstore bundle must NEVER produce verified=True when require_signature=True."""
    rel_dir, _, _ = _create_valid_release_dir(tmp_path)
    (rel_dir / "SHA256SUMS.txt.sig").unlink()
    (rel_dir / "SHA256SUMS.txt.sigstore.json").write_text(
        json.dumps({"mediaType": "application/vnd.dev.sigstore.bundle+json;version=0.2", "fake": True}),
        encoding="utf-8",
    )
    # 1. Without expected_cert_identity -> fails closed
    res_no_id = verify_release_dir(rel_dir, require_signature=True)
    assert res_no_id["verified"] is False
    assert res_no_id["checks"]["signature_verification"] == "FAILED"

    # 2. With expected_cert_identity -> invokes cosign (fails closed whether cosign rejects bundle or is absent)
    res_with_id = verify_release_dir(
        rel_dir,
        require_signature=True,
        expected_cert_identity="https://github.com/AnandBinuArjun/FORENSIC-NEXUS/.github/workflows/release.yml@refs/heads/main",
    )
    assert res_with_id["verified"] is False
    assert res_with_id["checks"]["signature_verification"] == "FAILED"


def test_release_gates_reject_duplicates_missing_gates_stale_evidence_and_commit_mismatch(tmp_path: Path) -> None:
    """Requirement 4: Reject duplicate gate IDs, missing canonical gates, stale timestamps, and commit mismatches."""
    base_reg = json.loads((ROOT / "docs" / "validation" / "validation-register.json").read_text(encoding="utf-8"))

    # 1. Duplicate gate ID
    dup = json.loads(json.dumps(base_reg))
    dup["release_gates"].append(dup["release_gates"][0])
    p_dup = tmp_path / "dup.json"
    p_dup.write_text(json.dumps(dup), encoding="utf-8")
    assert any("Duplicate gate identifier" in e for e in enforce_release_acceptance_gates(p_dup, "v0.1.0-alpha"))

    # 2. Missing canonical gate G-01
    missing = json.loads(json.dumps(base_reg))
    missing["release_gates"] = [g for g in missing["release_gates"] if g["id"] != "G-01"]
    p_miss = tmp_path / "miss.json"
    p_miss.write_text(json.dumps(missing), encoding="utf-8")
    errs_miss = enforce_release_acceptance_gates(p_miss, "v0.1.0-alpha")
    assert any("Missing mandatory canonical gate" in e for e in errs_miss)

    # 3. Stale validated_at (> 30 days)
    stale = json.loads(json.dumps(base_reg))
    stale["validated_at"] = "2020-01-01T00:00:00Z"
    p_stale = tmp_path / "stale.json"
    p_stale.write_text(json.dumps(stale), encoding="utf-8")
    assert any("Stale validation evidence" in e for e in enforce_release_acceptance_gates(p_stale, "v0.1.0-alpha"))

    # 4. Unrelated source commit when require_commit_match=True
    p_ok = tmp_path / "ok.json"
    p_ok.write_text(json.dumps(base_reg), encoding="utf-8")
    errs_commit = enforce_release_acceptance_gates(
        p_ok,
        "v0.1.0-alpha",
        expected_commit="0" * 40,
        require_commit_match=True,
    )
    assert any("commit mismatch" in e for e in errs_commit)


def test_release_verifier_rejects_archive_substitution_missing_container_sboms_and_bad_cyclonedx(tmp_path: Path) -> None:
    """Requirements 6 & 9: Detect archive hash substitution, missing container SBOMs, and invalid CycloneDX schema."""
    rel_dir, _, _ = _create_valid_release_dir(tmp_path)

    # 1. Container archive substitution
    prov_path = rel_dir / "release-provenance.json"
    prov = json.loads(prov_path.read_text(encoding="utf-8"))
    prov["container_archives"] = {"forensic-nexus-api": "b" * 64}
    prov_path.write_text(json.dumps(prov, indent=2) + "\n", encoding="utf-8")
    files = ["sbom.cdx.json", "release-provenance.json", "LICENSE"]
    sums_lines = [f"{hashlib.sha256((rel_dir / f).read_bytes()).hexdigest()}  {f}" for f in files]
    (rel_dir / "SHA256SUMS.txt").write_text("\n".join(sums_lines) + "\n", encoding="utf-8")

    res_arch = verify_release_dir(
        rel_dir,
        expected_version="v0.1.0-alpha",
        expected_archive_hashes={"forensic-nexus-api": "a" * 64},
        require_container_sboms=True,
    )
    assert res_arch["verified"] is False
    assert any("Container archive SHA-256 mismatch" in e for e in res_arch["errors"])
    assert any("Mandatory container SBOM not listed" in e for e in res_arch["errors"])

    # 2. Invalid CycloneDX schema
    (rel_dir / "sbom.cdx.json").write_text(json.dumps({"bomFormat": "SPDX", "specVersion": "0.1"}), encoding="utf-8")
    sums_lines2 = [f"{hashlib.sha256((rel_dir / f).read_bytes()).hexdigest()}  {f}" for f in files]
    (rel_dir / "SHA256SUMS.txt").write_text("\n".join(sums_lines2) + "\n", encoding="utf-8")
    res_sbom = verify_release_dir(rel_dir, expected_version="v0.1.0-alpha")
    assert res_sbom["verified"] is False
    assert any("invalid bomFormat" in e for e in res_sbom["errors"])


def test_release_verifier_rejects_unauthenticated_mandatory_files_and_incomplete_container_set(tmp_path: Path) -> None:
    """Task 9: Reject mandatory files omitted from SHA256SUMS.txt and incomplete 4-image release sets."""
    rel_dir, _, _ = _create_valid_release_dir(tmp_path)

    # 1. Incomplete container digest set (only 1 of 4 images)
    prov_path = rel_dir / "release-provenance.json"
    prov = json.loads(prov_path.read_text(encoding="utf-8"))
    prov["container_digests"] = {"forensic-nexus-api": "sha256:" + ("1" * 64)}
    prov_path.write_text(json.dumps(prov, indent=2) + "\n", encoding="utf-8")
    files = ["sbom.cdx.json", "release-provenance.json", "LICENSE"]
    sums = "\n".join(f"{hashlib.sha256((rel_dir / f).read_bytes()).hexdigest()}  {f}" for f in files) + "\n"
    (rel_dir / "SHA256SUMS.txt").write_text(sums, encoding="utf-8")

    res_inc = verify_release_dir(rel_dir, require_all_container_digests=True)
    assert res_inc["verified"] is False
    assert any("Incomplete container release set" in e for e in res_inc["errors"])

    # 2. Mandatory sbom.cdx.json omitted from SHA256SUMS.txt
    partial_sums = f"{hashlib.sha256((rel_dir / 'LICENSE').read_bytes()).hexdigest()}  LICENSE\n"
    (rel_dir / "SHA256SUMS.txt").write_text(partial_sums, encoding="utf-8")
    res_unauth = verify_release_dir(rel_dir, allow_unexpected_files=True)
    assert res_unauth["verified"] is False
    assert any("not listed in SHA256SUMS.txt" in e for e in res_unauth["errors"])


def test_trivy_policy_enforces_unfixed_critical_fixable_high_and_rejects_expired_exceptions(tmp_path: Path) -> None:
    """Task 3 & 9: Fail closed on unapproved unfixed CRITICAL, fixable HIGH, malformed reports, and expired exceptions."""
    # 1. Canonical empty exceptions file is valid
    _, canonical_errs = validate_vulnerability_exceptions(ROOT / "docs" / "security" / "vulnerability-exceptions.json")
    assert canonical_errs == []

    # 2. Malformed Trivy report fails closed
    bad_trivy = tmp_path / "bad.json"
    bad_trivy.write_text('{"not_results": []}', encoding="utf-8")
    assert any("missing 'Results'" in e for e in evaluate_trivy_report(bad_trivy))

    # 3. Unfixed CRITICAL + fixable HIGH blocked without exceptions
    trivy_rep = tmp_path / "trivy.json"
    trivy_rep.write_text(
        json.dumps(
            {
                "Results": [
                    {
                        "Vulnerabilities": [
                            {"VulnerabilityID": "CVE-2026-99991", "Severity": "CRITICAL", "PkgName": "openssl"},
                            {"VulnerabilityID": "CVE-2026-99992", "Severity": "HIGH", "PkgName": "zlib", "FixedVersion": "1.3.2"},
                        ]
                    }
                ]
            }
        ),
        encoding="utf-8",
    )
    errs = evaluate_trivy_report(trivy_rep, ROOT / "docs" / "security" / "vulnerability-exceptions.json")
    assert any("CVE-2026-99991" in e and "unfixed CRITICAL" in e for e in errs)
    assert any("CVE-2026-99992" in e and "fixable HIGH" in e for e in errs)

    # 4. Expired exception is rejected
    exp_file = tmp_path / "expired.json"
    exp_file.write_text(
        json.dumps(
            {
                "exceptions": [
                    {
                        "cve_id": "CVE-2026-99991",
                        "component": "openssl",
                        "severity": "CRITICAL",
                        "exploitability_assessment": "Not reachable",
                        "compensating_controls": "Network isolated",
                        "owner": "@AnandBinuArjun",
                        "expires_at": "2020-01-01T00:00:00Z",
                        "remediation_plan": "Upgrade base image",
                    }
                ]
            }
        ),
        encoding="utf-8",
    )
    exp_errs = evaluate_trivy_report(trivy_rep, exp_file)
    assert any("Expired vulnerability exception rejected" in e for e in exp_errs)


def test_web_container_updates_alpine_packages_before_blocking_scan() -> None:
    """Keep the web runtime patched while preserving the blocking Trivy policy."""
    dockerfile = (ROOT / "apps" / "web" / "Dockerfile").read_text(encoding="utf-8")
    runner_stage = dockerfile.split("FROM node:22-alpine AS runner", maxsplit=1)[1]
    assert "RUN apk upgrade --no-cache" in runner_stage

    workflow = (ROOT / ".github" / "workflows" / "release.yml").read_text(encoding="utf-8")
    scan_job = workflow.split("build-and-scan-containers:", maxsplit=1)[1].split(
        "\n  prepare-and-sign-release:", maxsplit=1
    )[0]
    assert 'exit-code: "0"' in scan_job
    assert "python tools/verify_release.py" in scan_job
    assert "if: always()" in scan_job
