"""Task 8 tests: multi-page PDF pagination, Unicode/XML escaping in DOCX, and signed offline PDF/DOCX export verification."""

from __future__ import annotations

import base64
import io
import zipfile
from pathlib import Path

from app.crypto import KeyManager, jcs_canonicalize, sha256_hex
from app.report_exporters import build_forensic_docx, build_forensic_pdf, build_signed_export_binding
from verify_report import verify_report_dict


def test_multipage_pdf_pagination_and_wrapping() -> None:
    """Verify long reports (>100 lines) paginate cleanly across multiple PDF pages without silent truncation."""
    long_lines = [f"Finding #{i:03d}: Evidence SHA-256 verification and detailed rationale " + ("X" * 60) for i in range(1, 105)]
    pdf = build_forensic_pdf(long_lines)
    assert pdf.startswith(b"%PDF-1.4\n")
    assert b"%%EOF" in pdf
    assert b"/Count 5" in pdf or b"/Count 4" in pdf or b"/Count 3" in pdf
    # Ensure final line (#104) was NOT silently truncated
    assert b"Finding #104" in pdf
    assert b"Page 1 of" in pdf


def test_docx_unicode_and_safe_xml_escaping() -> None:
    """Verify OOXML DOCX preserves Unicode and safely escapes XML control characters without macros."""
    lines = ["Investigator: José García — Case α/β", "Hostile text: <script>alert('xss')</script> & \"quotes\""]
    docx = build_forensic_docx("Unicode & Security Report", lines)
    with zipfile.ZipFile(io.BytesIO(docx), "r") as zf:
        assert not any(n.endswith(".bin") for n in zf.namelist()), "DOCX must contain zero VBA macro binaries"
        xml_text = zf.read("word/document.xml").decode("utf-8")
        assert "José García — Case α/β" in xml_text
        assert "&lt;script&gt;" in xml_text
        assert "<script>" not in xml_text


def test_signed_document_export_binding_offline_verification(tmp_path: Path) -> None:
    """Verify tools/verify_report.py --document validates Ed25519 export binding and catches 1-byte PDF tamper."""
    km = KeyManager("rep-bind-k1")
    content = {
        "title": "Signed PDF Report",
        "approved_findings": [{"id": "f1", "author": "alice", "reviewer": "bob", "body": {"claim": "Verified"}}],
    }
    mhash = sha256_hex(jcs_canonicalize(content))
    pdf_bytes = build_forensic_pdf(["Signed PDF Report", "Verified claim"])
    pdf_path = tmp_path / "report.pdf"
    pdf_path.write_bytes(pdf_bytes)

    binding = build_signed_export_binding(
        key_manager=km,
        report_id="rep-1",
        manifest_hash=mhash,
        document_format="pdf",
        document_bytes=pdf_bytes,
    )
    report_pkg = {
        "manifest_hash": mhash,
        "signature_b64": base64.b64encode(km.active_key.sign(mhash)).decode("ascii"),
        "key_id": "rep-bind-k1",
        "public_keys": km.get_public_keys(),
        "content": content,
        "export_binding": binding,
    }

    ok, errs = verify_report_dict(report_pkg, pdf_path)
    assert ok is True, errs

    # Tamper 1 byte in exported PDF -> offline verifier MUST fail
    bad_pdf = tmp_path / "tampered.pdf"
    bad_pdf.write_bytes(pdf_bytes + b" ")
    ok2, errs2 = verify_report_dict(report_pkg, bad_pdf)
    assert ok2 is False
    assert any("Document SHA-256 mismatch" in e for e in errs2)


def test_signed_report_key_rotation_revocation_substitution_and_docx_tamper(tmp_path: Path) -> None:
    """Phase 6 Task 12: Verify historical key retention, revocation rejection, manifest substitution, wrong key, and DOCX tamper."""
    km = KeyManager("rep-hist-v1")
    content_a = {
        "title": "Historical Key Report A",
        "approved_findings": [{"id": "fa1", "author": "alice", "reviewer": "bob", "body": {"claim": "Fact A"}}],
    }
    mhash_a = sha256_hex(jcs_canonicalize(content_a))
    sig_a = base64.b64encode(km.active_key.sign(mhash_a)).decode("ascii")
    docx_a = build_forensic_docx("Historical Key Report A", ["Fact A"])
    docx_a_path = tmp_path / "report_a.docx"
    docx_a_path.write_bytes(docx_a)
    binding_a = build_signed_export_binding(
        key_manager=km, report_id="rep-a", manifest_hash=mhash_a, document_format="docx", document_bytes=docx_a
    )

    # Rotate to v2; v1 historical report MUST still verify with combined public_keys
    km_v2 = KeyManager("rep-hist-v2")
    combined_pub_keys = {**km.get_public_keys(), **km_v2.get_public_keys()}
    pkg_a = {
        "manifest_hash": mhash_a,
        "signature_b64": sig_a,
        "key_id": "rep-hist-v1",
        "public_keys": combined_pub_keys,
        "content": content_a,
        "export_binding": binding_a,
    }
    ok_hist, errs_hist = verify_report_dict(pkg_a, docx_a_path)
    assert ok_hist is True, errs_hist

    # 1. Revoked key rejection
    pkg_revoked = dict(pkg_a, revoked_key_ids=["rep-hist-v1"])
    ok_rev, errs_rev = verify_report_dict(pkg_revoked, docx_a_path)
    assert ok_rev is False
    assert any("revoked" in e for e in errs_rev)

    # 2. Manifest substitution rejection (binding_a attached to Report B)
    content_b = {
        "title": "Report B",
        "approved_findings": [{"id": "fb1", "author": "alice", "reviewer": "carol", "body": {"claim": "Fact B"}}],
    }
    mhash_b = sha256_hex(jcs_canonicalize(content_b))
    pkg_sub = {
        "manifest_hash": mhash_b,
        "signature_b64": base64.b64encode(km_v2.active_key.sign(mhash_b)).decode("ascii"),
        "key_id": "rep-hist-v2",
        "public_keys": combined_pub_keys,
        "content": content_b,
        "export_binding": binding_a,
    }
    ok_sub, errs_sub = verify_report_dict(pkg_sub, docx_a_path)
    assert ok_sub is False
    assert any("does not match report manifest_hash" in e for e in errs_sub)

    # 3. Wrong public key rejection (different key material mapped to rep-hist-v1)
    rogue_km = KeyManager("rogue-attacker-key")
    pkg_wrong_key = dict(pkg_a, public_keys={"rep-hist-v1": rogue_km.active_key.public_key_b64()})
    ok_wk, errs_wk = verify_report_dict(pkg_wrong_key, docx_a_path)
    assert ok_wk is False
    assert any("Invalid Ed25519 signature" in e for e in errs_wk)

    # 4. DOCX 1-byte tamper rejection
    tampered_docx = tmp_path / "tampered_a.docx"
    tampered_docx.write_bytes(docx_a + b"\x00")
    ok_dt, errs_dt = verify_report_dict(pkg_a, tampered_docx)
    assert ok_dt is False
    assert any("Document SHA-256 mismatch" in e for e in errs_dt)
