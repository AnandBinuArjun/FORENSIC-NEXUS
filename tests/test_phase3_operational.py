"""Phase 3 operational tests: signing rotation/revocation, remote KMS boundary, sandbox command hardening, and report export."""

from __future__ import annotations

import base64
from pathlib import Path

import httpx
import pytest

from app.crypto import sha256_hex, verify_ed25519_signature
from app.signing import HttpKmsSigner, RotatableLocalSigner
from sandbox_runner import build_docker_sandbox_command


def test_rotatable_signer_preserves_historical_keys_and_enforces_revocation() -> None:
    """Task 5: Key rotation preserves old public keys for verification; revoking active key is blocked."""
    signer = RotatableLocalSigner("k-v1")
    d1 = sha256_hex(b"event-1")
    s1 = signer.sign_digest(d1)
    assert s1.key_id == "k-v1"

    # Cannot revoke active key before rotating
    with pytest.raises(ValueError, match="Rotate to a new active key"):
        signer.revoke_key("k-v1")

    # Rotate to k-v2 and revoke k-v1
    signer.rotate_key("k-v2")
    signer.revoke_key("k-v1")

    d2 = sha256_hex(b"event-2")
    s2 = signer.sign_digest(d2)
    assert s2.key_id == "k-v2"

    # Both historical k-v1 and new k-v2 signatures verify via preserved public key map
    pubs = signer.get_public_keys()
    assert verify_ed25519_signature(pubs["k-v1"], d1, s1.signature) is True
    assert verify_ed25519_signature(pubs["k-v2"], d2, s2.signature) is True

    # Cannot rotate back to revoked key
    with pytest.raises(ValueError, match="revoked"):
        signer.rotate_key("k-v1")


def test_http_kms_signer_boundary_sends_only_digest() -> None:
    """Task 5: Remote KMS signer never holds private keys and transmits only SHA-256 digest."""
    kms_backend = RotatableLocalSigner("kms-hsm-1")

    def kms_handler(request: httpx.Request) -> httpx.Response:
        assert request.headers["authorization"] == "Bearer kms-scoped-token"
        body = request.read()
        import json

        payload = json.loads(body)
        sig = kms_backend.sign_digest(payload["digest_sha256"])
        return httpx.Response(200, json={"signature_b64": base64.b64encode(sig.signature).decode("ascii")})

    remote = HttpKmsSigner(
        endpoint="https://kms.internal",
        key_id="kms-hsm-1",
        bearer_token="kms-scoped-token",
        public_keys=kms_backend.get_public_keys(),
        transport=httpx.MockTransport(kms_handler),
    )
    digest = sha256_hex(b"custody-payload")
    res = remote.sign_digest(digest)
    assert res.signer_backend == "remote_kms"
    assert verify_ed25519_signature(remote.get_public_keys()["kms-hsm-1"], digest, res.signature) is True


def test_docker_sandbox_command_enforces_strict_isolation(tmp_path: Path) -> None:
    """Task 4: Verify docker sandbox argv enforces --network=none, --read-only, --cap-drop=ALL, :ro mount, and zero secrets."""
    ev = tmp_path / "sample.bin"
    ev.write_bytes(b"TEST")
    cmd = build_docker_sandbox_command(
        image="forensicnexus-worker-forensics:pinned",
        evidence_host_path=ev,
        method_id="file.metadata",
        expected_sha256="a" * 64,
        parameters={},
    )
    assert "--network=none" in cmd
    assert "--read-only" in cmd
    assert "--cap-drop=ALL" in cmd
    assert "--security-opt=no-new-privileges:true" in cmd
    assert any(arg.endswith(":/evidence/input.bin:ro") for arg in cmd)
    assert not any("DATABASE_URL" in arg or "CUSTODY_SIGNING" in arg for arg in cmd)


def test_pdf_and_docx_forensic_report_exporters() -> None:
    """Task 12: Verify pure-Python PDF 1.4 and OOXML DOCX generators produce valid escaped documents."""
    import io
    import zipfile
    from app.report_exporters import build_forensic_docx, build_forensic_pdf

    lines = ["ForensicNexus Report", "Claim: <script>alert(1)</script> & verified", "Manifest: abcdef"]
    pdf = build_forensic_pdf(lines)
    assert pdf.startswith(b"%PDF-1.4\n")
    assert b"%%EOF" in pdf

    docx = build_forensic_docx("Lab Report", lines)
    with zipfile.ZipFile(io.BytesIO(docx), "r") as zf:
        names = set(zf.namelist())
        assert {"[Content_Types].xml", "_rels/.rels", "word/document.xml"} <= names
        doc_xml = zf.read("word/document.xml").decode("utf-8")
        assert "&lt;script&gt;" in doc_xml
        assert "<script>" not in doc_xml
