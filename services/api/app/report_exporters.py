"""
Zero-dependency standards-compliant multi-page PDF 1.4 and OOXML DOCX forensic report exporters (Task 8).

Features:
- Word-wrapping and automatic multi-page PDF 1.4 pagination (zero silent truncation on long reports).
- XML-escaped OOXML DOCX generation with Unicode preservation and zero executable/macro content.
- Cryptographically signed document-export binding linking exported PDF/DOCX SHA-256 to the
  canonical Ed25519-signed report manifest for offline verification via tools/verify_report.py.
"""

from __future__ import annotations

import base64
import hashlib
import io
import textwrap
import zipfile
from datetime import datetime, timezone
from typing import Any
from xml.sax.saxutils import escape as xml_escape

from .crypto import KeyManager, jcs_canonicalize, sha256_hex

LINES_PER_PAGE = 44
WRAP_WIDTH = 88


def _pdf_escape(text: str) -> str:
    safe = text.encode("latin-1", errors="replace").decode("latin-1")
    return safe.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def _wrap_lines(lines: list[str], width: int = WRAP_WIDTH) -> list[str]:
    wrapped: list[str] = []
    for raw in lines:
        if not raw:
            wrapped.append("")
            continue
        wrapped.extend(textwrap.wrap(raw, width=width, break_long_words=True, break_on_hyphens=False) or [""])
    return wrapped


def build_forensic_pdf(lines: list[str]) -> bytes:
    """Generate a valid multi-page PDF 1.4 document with word-wrapping, page footers, and exact xref table."""
    wrapped = _wrap_lines(lines)
    pages_lines: list[list[str]] = [
        wrapped[i : i + LINES_PER_PAGE] for i in range(0, max(len(wrapped), 1), LINES_PER_PAGE)
    ]
    total_pages = len(pages_lines)

    # Object 1: Catalog, Object 2: Pages, Object 3: Helvetica Font
    # For each page p (0-based): Page object = 4 + 2*p, Content stream object = 5 + 2*p
    page_obj_ids = [4 + 2 * p for p in range(total_pages)]
    kids_str = " ".join(f"{pid} 0 R" for pid in page_obj_ids)

    objects: list[bytes] = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        f"2 0 obj\n<< /Type /Pages /Kids [{kids_str}] /Count {total_pages} >>\nendobj\n".encode("ascii"),
        b"3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    ]

    for p_idx, page_body in enumerate(pages_lines):
        page_id = 4 + 2 * p_idx
        content_id = 5 + 2 * p_idx
        cmds = ["BT", "/F1 10 Tf", "48 760 Td", "15 TL"]
        for l_idx, line in enumerate(page_body):
            esc = _pdf_escape(line)
            cmds.append(f"({esc}) Tj" if l_idx == 0 else f"T* ({esc}) Tj")
        # Footer with page number
        footer = _pdf_escape(f"ForensicNexus Signed Report — Page {p_idx + 1} of {total_pages}")
        cmds.extend(["ET", "BT", "/F1 8 Tf", "48 30 Td", f"({footer}) Tj", "ET"])
        stream = "\n".join(cmds).encode("latin-1")

        objects.append(
            f"{page_id} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            f"/Resources << /Font << /F1 3 0 R >> >> /Contents {content_id} 0 R >>\nendobj\n".encode("ascii")
        )
        objects.append(
            f"{content_id} 0 obj\n<< /Length {len(stream)} >>\nstream\n".encode("ascii")
            + stream
            + b"\nendstream\nendobj\n"
        )

    out = bytearray(b"%PDF-1.4\n")
    offsets: list[int] = [0]
    for obj in objects:
        offsets.append(len(out))
        out.extend(obj)

    xref_pos = len(out)
    out.extend(f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode("ascii"))
    for off in offsets[1:]:
        out.extend(f"{off:010d} 00000 n \n".encode("ascii"))
    out.extend(
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("ascii")
    )
    return bytes(out)


def build_forensic_docx(title: str, lines: list[str]) -> bytes:
    """Generate a valid OOXML .docx archive with UTF-8 Unicode support and strict XML escaping (no macros)."""
    content_types = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
        "</Types>"
    )
    rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
        "</Relationships>"
    )
    paras = [f'<w:p><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">{xml_escape(title)}</w:t></w:r></w:p>']
    for line in lines:
        paras.append(f'<w:p><w:r><w:t xml:space="preserve">{xml_escape(line)}</w:t></w:r></w:p>')
    document_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        f"<w:body>{''.join(paras)}</w:body></w:document>"
    )

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", content_types)
        zf.writestr("_rels/.rels", rels)
        zf.writestr("word/document.xml", document_xml)
    return buf.getvalue()


def build_signed_export_binding(
    *,
    key_manager: KeyManager,
    report_id: str,
    manifest_hash: str,
    document_format: str,
    document_bytes: bytes,
) -> dict[str, Any]:
    """Cryptographically bind an exported PDF/DOCX file SHA-256 to the signed report manifest."""
    binding_payload = {
        "report_id": report_id,
        "report_manifest_hash": manifest_hash,
        "document_format": document_format,
        "document_sha256": hashlib.sha256(document_bytes).hexdigest(),
        "document_size_bytes": len(document_bytes),
        "bound_at_utc": datetime.now(timezone.utc).isoformat(),
    }
    binding_hash = sha256_hex(jcs_canonicalize(binding_payload))
    sig = key_manager.active_key.sign(binding_hash)
    return {
        "binding": binding_payload,
        "binding_hash": binding_hash,
        "signature_b64": base64.b64encode(sig).decode("ascii"),
        "key_id": key_manager.active_key.key_id,
        "public_keys": key_manager.get_public_keys(),
    }
