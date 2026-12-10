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
