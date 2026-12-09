"""Unit and negative tests for RFC 8785 JCS, Ed25519 signing, streaming SHA-256, and offline verifier."""

from __future__ import annotations

import copy
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import pytest

from app.crypto import KeyManager, jcs_canonicalize, sha256_hex, verify_ed25519_signature
from app.custody import GENESIS_PREV_HASH, compute_custody_event_hash
from verify_manifest import verify_manifest_dict


def test_rfc8785_jcs_canonicalization_vectors() -> None:
    """Verify key sorting, whitespace elimination, and number formatting per RFC 8785."""
    data = {"b": 1, "a": {"z": True, "a": None, "m": [3, 1.0, 1.5]}, "empty": ""}
    canonical = jcs_canonicalize(data).decode("utf-8")
    assert canonical == '{"a":{"a":null,"m":[3,1,1.5],"z":true},"b":1,"empty":""}'


def test_sha256_known_vectors() -> None:
    """Verify SHA-256 against NIST known test vectors."""
    assert sha256_hex(b"") == "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
    assert sha256_hex(b"abc") == "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"


def test_ed25519_sign_and_tamper_detection() -> None:
    """Verify Ed25519 signature validates original digest and rejects modified digest."""
    km = KeyManager("test-k1")
    digest = sha256_hex(b"custody-event-payload")
    sig = km.active_key.sign(digest)
    pub_b64 = km.get_public_keys()["test-k1"]

    assert verify_ed25519_signature(pub_b64, digest, sig) is True
    tampered_digest = sha256_hex(b"custody-event-payloab")
    assert verify_ed25519_signature(pub_b64, tampered_digest, sig) is False


def test_offline_verifier_detects_tampering_and_validates_clean_manifest(tmp_path: Path) -> None:
    """Verify independent manifest verifier passes clean manifest and catches all tamper modes."""
    km = KeyManager("test-k1")
    evidence_bytes = b"FORENSIC_EVIDENCE_BYTES_V1"
    ev_file = tmp_path / "evidence.bin"
    ev_file.write_bytes(evidence_bytes)

    payload1 = {"actor": "alice", "action": "acquired", "reason": "lab test"}
    h1 = compute_custody_event_hash(
        schema_version="1.0",
        tenant_id="t1",
        case_id="c1",
        evidence_id="e1",
        seq=1,
        prev_hash=GENESIS_PREV_HASH,
        payload=payload1,
    )
    import base64

    sig1 = base64.b64encode(km.active_key.sign(h1)).decode("ascii")

    manifest = {
        "manifest_version": "1.0",
        "evidence": {
            "id": "e1",
            "tenant_id": "t1",
            "case_id": "c1",
            "sha256": hashlib.sha256(evidence_bytes).hexdigest(),
            "size_bytes": len(evidence_bytes),
        },
        "public_keys": km.get_public_keys(),
        "custody_events": [
            {
                "tenant_id": "t1",
                "case_id": "c1",
                "evidence_id": "e1",
                "seq": 1,
                "schema_version": "1.0",
                "payload": payload1,
                "prev_hash": GENESIS_PREV_HASH,
                "event_hash": h1,
                "signature_b64": sig1,
                "key_id": "test-k1",
            }
        ],
        "checkpoints": [],
    }

    ok, errs = verify_manifest_dict(manifest, ev_file)
    assert ok is True, errs

    # 1. Tamper custody payload
    m_tamper_payload = copy.deepcopy(manifest)
    m_tamper_payload["custody_events"][0]["payload"]["reason"] = "tampered"
    ok, errs = verify_manifest_dict(m_tamper_payload, ev_file)
    assert ok is False
    assert any("Event hash mismatch" in e for e in errs)

    # 2. Tamper evidence file by 1 byte
    bad_file = tmp_path / "bad_evidence.bin"
    bad_file.write_bytes(b"FORENSIC_EVIDENCE_BYTES_V2")
    ok, errs = verify_manifest_dict(manifest, bad_file)
    assert ok is False
    assert any("SHA-256 mismatch" in e for e in errs)

    # 3. CLI execution
    manifest_path = tmp_path / "manifest.json"
    manifest_path.write_text(json.dumps(manifest), encoding="utf-8")
    verifier_script = Path(__file__).resolve().parents[1] / "tools" / "verify_manifest.py"
    res = subprocess.run(
        [sys.executable, str(verifier_script), "--manifest", str(manifest_path), "--evidence-file", str(ev_file)],
        capture_output=True,
        text=True,
    )
    assert res.returncode == 0
    assert "VERIFIED:" in res.stdout
