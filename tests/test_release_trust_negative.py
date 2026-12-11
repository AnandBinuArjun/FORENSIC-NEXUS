"""Negative security regression tests for website release trust & manifest validation."""

from __future__ import annotations

import copy
import importlib.util
import json
import subprocess
import sys
from pathlib import Path
from unittest import mock

import pytest

ROOT = Path(__file__).resolve().parents[1]
SYNC_PATH = ROOT / "scripts" / "website" / "sync_releases.py"
VALIDATOR_PATH = ROOT / "scripts" / "website" / "validate_release_manifest.py"
MANIFEST_PATH = ROOT / "apps" / "website" / "content" / "releases-manifest.json"


def _load_sync_module():
    spec = importlib.util.spec_from_file_location("sync_releases", SYNC_PATH)
    assert spec and spec.loader
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_rejects_unallowlisted_download_hosts_and_ci_artifact_urls() -> None:
    mod = _load_sync_module()
    assert not mod.is_allowed_download_url("https://evil.example.com/ForensicNexus.exe")
    assert not mod.is_allowed_download_url("http://github.com/AnandBinuArjun/FORENSIC-NEXUS/releases/download/v0.1.0-alpha/a.exe")
    assert not mod.is_allowed_download_url("https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/runs/12345/artifacts/67890")
    assert not mod.is_allowed_download_url("https://github.com/OtherUser/FORENSIC-NEXUS/releases/download/v0.1.0-alpha/a.exe")
    assert mod.is_allowed_download_url("https://github.com/AnandBinuArjun/FORENSIC-NEXUS/releases/download/v0.1.0-alpha/ForensicNexus_0.1.0-1_x64-setup.exe")


def test_rejects_duplicate_filenames_in_sha256sums() -> None:
    mod = _load_sync_module()
    dup = (
        f"{'a' * 64}  ForensicNexus_0.1.0-1_x64-setup.exe\n"
        f"{'b' * 64}  ForensicNexus_0.1.0-1_x64-setup.exe\n"
    )
    with pytest.raises(ValueError, match="Duplicate filename"):
        mod.parse_sha256sums_text(dup)


def test_verify_downloaded_asset_sha256_fails_closed_on_hash_mismatch() -> None:
    mod = _load_sync_module()

    def _fake_curl(cmd: list[str], **_kwargs):
        out_idx = cmd.index("-o") + 1
        Path(cmd[out_idx]).write_bytes(b"tampered-installer-payload")
        return subprocess.CompletedProcess(cmd, 0)

    with mock.patch.object(mod.subprocess, "run", side_effect=_fake_curl):
        ok = mod.verify_downloaded_asset_sha256(
            "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/releases/download/v0.1.0-alpha/ForensicNexus_0.1.0-1_x64-setup.exe",
            "0" * 64,
        )
    assert ok is False


def test_validator_rejects_substituted_manifest_host_and_forged_crypto_verified(tmp_path: Path) -> None:
    base = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))

    # Case 1: substituted untrusted download host
    bad_host = copy.deepcopy(base)
    bad_host["releases"][0]["assets"][2]["download_url"] = "https://attacker.invalid/ForensicNexus_0.1.0-1_x64-setup.exe"
    p1 = tmp_path / "bad_host.json"
    p1.write_text(json.dumps(bad_host), encoding="utf-8")
    r1 = subprocess.run([sys.executable, str(VALIDATOR_PATH), "--manifest", str(p1)], capture_output=True, text=True)
    assert r1.returncode != 0

    # Case 2: forged CRYPTOGRAPHICALLY_VERIFIED when sigstore_signature_verified is False
    forged = copy.deepcopy(base)
    forged["releases"][0]["verification_status"] = "CRYPTOGRAPHICALLY_VERIFIED"
    forged["releases"][0]["trust_states"]["sigstore_signature_verified"] = False
    p2 = tmp_path / "forged_sigstore.json"
    p2.write_text(json.dumps(forged), encoding="utf-8")
    r2 = subprocess.run([sys.executable, str(VALIDATOR_PATH), "--manifest", str(p2)], capture_output=True, text=True)
    assert r2.returncode != 0


def test_try_verify_sigstore_bundle_preserves_exact_crlf_bytes() -> None:
    mod = _load_sync_module()
    observed: dict[str, bytes] = {}

    def _fake_cosign(cmd: list[str], **_kwargs):
        blob_path = Path(cmd[-1])
        observed["blob"] = blob_path.read_bytes()
        return subprocess.CompletedProcess(cmd, 0, stdout="Verified OK", stderr="")

    crlf_payload = b"4a2625a9b7817c449930f1e32b956e12de56e341022c56d4dd5ce36e514930e2  backend-manifest.json\r\n"
    with mock.patch.object(mod.shutil, "which", return_value="/usr/bin/cosign"):
        with mock.patch.object(mod.subprocess, "run", side_effect=_fake_cosign):
            status = mod.try_verify_sigstore_bundle(crlf_payload, b'{"cert":"test"}')
    assert status == "VERIFIED"
    assert observed["blob"] == crlf_payload
    assert b"\r\n" in observed["blob"]
