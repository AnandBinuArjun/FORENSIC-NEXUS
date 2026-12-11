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
from verify_release import verify_release_dir  # noqa: E402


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
    assert res["checks"]["sbom_components"] >= 20
    assert res["checks"]["ed25519_signature"] == "VERIFIED"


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
