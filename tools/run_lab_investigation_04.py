#!/usr/bin/env python3
"""
Phase 6 Task 8: Reproducible Authorised Lab Investigation 04 — Network & Email Forensics.
Generates a deterministic synthetic libpcap capture and RFC 5322 .eml message, ingests both
through ForensicNexus, runs network.pcap_email (and records Zeek/TShark availability),
produces signed PDF & DOCX reports, and verifies custody and export bindings offline.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import shutil
import struct
import sys
import tempfile
from pathlib import Path

from httpx import ASGITransport, AsyncClient

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT / "services" / "api", ROOT / "services" / "worker", ROOT / "tools"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from app.auth import get_dev_idp  # noqa: E402
from app.config import Settings  # noqa: E402
from app.crypto import KeyManager  # noqa: E402
from app.main import create_app  # noqa: E402
from app.report_exporters import (  # noqa: E402
    build_forensic_docx,
    build_forensic_pdf,
    build_signed_export_binding,
)
from verify_manifest import verify_manifest_dict  # noqa: E402
from verify_report import verify_report_dict  # noqa: E402
from worker import process_outbox_batch  # noqa: E402


def build_synthetic_pcap() -> bytes:
    """Create a deterministic libpcap v2.4 capture with 3 timestamped packets."""
    buf = bytearray()
    # Global header: little-endian magic, v2.4, tz=0, sigfigs=0, snaplen=65535, linktype=1 (Ethernet)
    buf.extend(struct.pack("<IHHiIII", 0xA1B2C3D4, 2, 4, 0, 0, 65535, 1))
    packets = [
        (1764580000, 100000, b"\x00" * 14 + b"DNS-QUERY c2.example.invalid A 198.51.100.42"),
        (1764580005, 250000, b"\x00" * 14 + b"TCP-SYN 192.0.2.10:51234 -> 198.51.100.42:443"),
        (1764580012, 500000, b"\x00" * 14 + b"GET /stage2.bin HTTP/1.1\r\nHost: c2.example.invalid\r\n\r\n"),
    ]
    for ts_sec, ts_usec, payload in packets:
        buf.extend(struct.pack("<IIII", ts_sec, ts_usec, len(payload), len(payload)))
        buf.extend(payload)
    return bytes(buf)


def build_synthetic_eml() -> bytes:
    return (
        "From: billing-alert@example.invalid\r\n"
        "To: analyst@lab.local\r\n"
        "Date: Mon, 01 Dec 2026 09:05:00 +0000\r\n"
        "Subject: Synthetic BEC Invoice Review\r\n"
        "Message-ID: <lab-c04-001@example.invalid>\r\n"
        "Authentication-Results: mx.lab.local; spf=fail; dkim=none; dmarc=fail\r\n"
        "MIME-Version: 1.0\r\n"
        "Content-Type: text/plain; charset=utf-8\r\n\r\n"
        "Synthetic lab email body referencing https://c2.example.invalid/stage2.bin\r\n"
    ).encode("utf-8")


async def run_investigation() -> dict[str, object]:
    with tempfile.TemporaryDirectory(prefix="fn_case04_") as td:
        tmp = Path(td)
        settings = Settings(
            environment="test",
            database_url=f"sqlite:///{(tmp / 'case04.db').as_posix()}",
            auth_mode="dev_local_jwks",
            local_vault_dir=tmp / "vault",
            checkpoint_dir=tmp / "checkpoints",
            kms_key_id="lab-case04-ed25519-v1",
        )
        app = create_app(settings)
        idp = get_dev_idp()
        owner_tok = idp.issue_token("lab_owner", issuer=settings.oidc_issuer, audience=settings.oidc_audience)
        reviewer_tok = idp.issue_token("lab_reviewer", issuer=settings.oidc_issuer, audience=settings.oidc_audience)

        fixtures = [
            ("lab_capture.pcap", "pcap", build_synthetic_pcap()),
            ("phish_alert.eml", "other", build_synthetic_eml()),
        ]

        async with app.router.lifespan_context(app):
            async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
                c_id = (
                    await client.post(
                        "/api/v1/cases",
                        json={"title": "Case 04 — Network & Email Forensics Lab", "authority": "LAB-CHARTER-04", "scope": "Synthetic libpcap and RFC 5322 EML"},
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c04-case"},
                    )
                ).json()["id"]
                await client.post(
                    f"/api/v1/cases/{c_id}/memberships",
                    json={"subject": "lab_reviewer", "role": "reviewer"},
                    headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c04-rev"},
                )

                ev_records = []
                for idx, (fname, stype, raw) in enumerate(fixtures, start=1):
                    sha = hashlib.sha256(raw).hexdigest()
                    ev = (
                        await client.post(
                            f"/api/v1/cases/{c_id}/evidence",
                            json={
                                "filename": fname,
                                "expected_sha256": sha,
                                "expected_size_bytes": len(raw),
                                "source": {
                                    "source_type": stype,
                                    "source_identifier": "LAB-NET-SENSOR-01",
                                    "acquisition_tool": "lab-synthetic-pcap-generator",
                                    "acquisition_tool_version": "1.0.0",
                                    "acquisition_authority": "LAB-CHARTER-04",
                                },
                            },
                            headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": f"idem-c04-res-{idx}"},
                        )
                    ).json()
                    await client.put(ev["upload_url"], content=raw, headers={"Authorization": f"Bearer {owner_tok}"})
                    fin = (
                        await client.post(
                            f"/api/v1/cases/{c_id}/evidence/{ev['id']}/finalize",
                            json={"upload_session_id": ev["upload_session_id"]},
                            headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": f"idem-c04-fin-{idx}"},
                        )
                    ).json()
                    await client.post(
                        f"/api/v1/cases/{c_id}/runs",
                        json={"evidence_id": ev["id"], "method_id": "network.pcap_email", "method_version": "1.0.0", "parameters": {}},
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": f"idem-c04-run-{idx}"},
                    )
                    ev_records.append({"filename": fname, "sha256": sha, "size_bytes": len(raw), "object_key": fin["object_key"], "evidence_id": ev["id"]})

                km = KeyManager(settings.kms_key_id)
                await process_outbox_batch(app.state.session_factory, app.state.vault, km, settings.checkpoint_dir, batch_size=50)

                arts = (await client.get(f"/api/v1/cases/{c_id}/artefacts", headers={"Authorization": f"Bearer {owner_tok}"})).json()
                events = (await client.get(f"/api/v1/cases/{c_id}/events", headers={"Authorization": f"Bearer {owner_tok}"})).json()

                finding = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/findings",
                        json={
                            "claim": "Synthetic libpcap packets and RFC 5322 email parsed with packet/header locators and normalised UTC timestamps.",
                            "classification": "observed_fact",
                            "source_artefact_ids": [a["id"] for a in arts],
                            "rationale": f"Correlated {len(arts)} network/email artefacts across 2 verified lab files.",
                            "competing_explanations": ["Synthetic laboratory capture for method validation."],
                        },
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c04-find"},
                    )
                ).json()
                await client.post(
                    f"/api/v1/cases/{c_id}/findings/{finding['id']}/review",
                    json={"decision": "approved", "reason": "Automated lab verification (not human legal sign-off)", "revision": 1},
                    headers={"Authorization": f"Bearer {reviewer_tok}", "Idempotency-Key": "idem-c04-appr"},
                )
                rep = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/reports",
                        json={"title": "Case 04 Network & Email Lab Report", "finding_ids": [finding["id"]]},
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c04-rep"},
                    )
                ).json()

                m0 = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/evidence/{ev_records[0]['evidence_id']}/export-manifest",
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c04-exp"},
                    )
                ).json()
                custody_ok, custody_errs = verify_manifest_dict(m0, settings.local_vault_dir / "vault" / ev_records[0]["object_key"])
                assert custody_ok, custody_errs

                lines = [
                    f"Case 04 Report: {rep['title']}",
                    f"Manifest Hash: {rep['manifest_hash']}",
                    f"Artefacts: {len(arts)} | Timeline Events: {len(events)}",
                ]
                pdf_bytes = build_forensic_pdf(lines)
                docx_bytes = build_forensic_docx("Case 04 Network & Email Lab Report", lines)
                pdf_file, docx_file = tmp / "case04.pdf", tmp / "case04.docx"
                pdf_file.write_bytes(pdf_bytes)
                docx_file.write_bytes(docx_bytes)

                rep_pdf = dict(rep)
                rep_pdf["export_binding"] = build_signed_export_binding(
                    key_manager=km, report_id=rep["id"], manifest_hash=rep["manifest_hash"], document_format="pdf", document_bytes=pdf_bytes
                )
                pdf_ok, pdf_errs = verify_report_dict(rep_pdf, pdf_file)
                assert pdf_ok, pdf_errs

                rep_docx = dict(rep)
                rep_docx["export_binding"] = build_signed_export_binding(
                    key_manager=km, report_id=rep["id"], manifest_hash=rep["manifest_hash"], document_format="docx", document_bytes=docx_bytes
                )
                docx_ok, docx_errs = verify_report_dict(rep_docx, docx_file)
                assert docx_ok, docx_errs

                return {
                    "case_title": "Case 04 — Network & Email Forensics Lab",
                    "evidence_inventory": [{k: r[k] for k in ("filename", "sha256", "size_bytes")} for r in ev_records],
                    "artefacts_extracted": len(arts),
                    "timeline_events": len(events),
                    "event_types": sorted({e["event_type"] for e in events}),
                    "zeek_available": bool(shutil.which("zeek")),
                    "tshark_available": bool(shutil.which("tshark")),
                    "custody_manifest_verified_offline": custody_ok,
                    "signed_pdf_verified_offline": pdf_ok,
                    "signed_docx_verified_offline": docx_ok,
                    "human_investigator_signoff": "PENDING (automated lab execution only)",
                }


if __name__ == "__main__":
    print(json.dumps(asyncio.run(run_investigation()), indent=2))
