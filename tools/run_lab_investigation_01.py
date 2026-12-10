#!/usr/bin/env python3
"""
Task 7: Reproducible Authorised Lab Investigation 01 — Windows Endpoint Forensics.
Executes end-to-end through the real ForensicNexus FastAPI control plane, outbox worker,
LocalDevVault, Ed25519 custody ledger, multi-page PDF exporter, and offline verifiers
(tools/verify_manifest.py & tools/verify_report.py) using deterministic synthetic lab fixtures.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import sqlite3
import struct
import sys
import tempfile
from pathlib import Path

from httpx import ASGITransport, AsyncClient

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT / "services" / "api", ROOT / "services" / "worker", ROOT / "tools"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from adapters.windows_artefacts_adapter import LNK_CLSID  # noqa: E402
from app.auth import get_dev_idp  # noqa: E402
from app.config import Settings  # noqa: E402
from app.crypto import KeyManager  # noqa: E402
from app.main import create_app  # noqa: E402
from app.report_exporters import build_forensic_pdf, build_signed_export_binding  # noqa: E402
from verify_manifest import verify_manifest_dict  # noqa: E402
from verify_report import verify_report_dict  # noqa: E402
from worker import process_outbox_batch  # noqa: E402


async def run_investigation() -> dict[str, object]:
    with tempfile.TemporaryDirectory(prefix="fn_case01_") as td:
        tmp = Path(td)
        settings = Settings(
            environment="test",
            database_url=f"sqlite:///{(tmp / 'case01.db').as_posix()}",
            auth_mode="dev_local_jwks",
            local_vault_dir=tmp / "vault",
            checkpoint_dir=tmp / "checkpoints",
            kms_key_id="lab-case01-ed25519-v1",
        )
        app = create_app(settings)
        idp = get_dev_idp()
        owner_tok = idp.issue_token("lab_owner", issuer=settings.oidc_issuer, audience=settings.oidc_audience)
        reviewer_tok = idp.issue_token("lab_reviewer", issuer=settings.oidc_issuer, audience=settings.oidc_audience)

        # Build 4 deterministic synthetic lab fixtures
        evtx_bytes = (
            json.dumps({"event_id": 4624, "record_id": 1001, "timestamp": "2026-12-01T09:00:00Z", "computer": "LAB-WIN11-01", "user": "lab_user"})
            + "\n"
            + json.dumps({"event_id": 4688, "record_id": 1002, "timestamp": "2026-12-01T09:02:15Z", "computer": "LAB-WIN11-01", "user": "lab_user", "process": "powershell.exe"})
        ).encode("utf-8")

        hist_path = tmp / "History"
        conn = sqlite3.connect(hist_path)
        conn.execute("CREATE TABLE urls (id INTEGER PRIMARY KEY, url TEXT, title TEXT, visit_count INTEGER, last_visit_time INTEGER)")
        conn.execute("INSERT INTO urls VALUES (1, 'https://example.invalid/payload.zip', 'Lab Download', 1, 13409053300000000)")
        conn.commit()
        conn.close()
        hist_bytes = hist_path.read_bytes()

        lnk_bytes = b"\x4c\x00\x00\x00" + LNK_CLSID + struct.pack("<IIQQQI", 0x01, 0x20, 13409053350000000, 13409053350000000, 13409053350000000, 8192) + b"\x00" * 20
        orig_del = "C:\\Users\\lab_user\\Downloads\\payload.zip\x00".encode("utf-16-le")
        rec_bytes = struct.pack("<QQQI", 2, 8192, 13409053400000000, len(orig_del) // 2) + orig_del

        fixtures = [
            ("Security.jsonl", "evtx", "windows.evtx", evtx_bytes),
            ("History.sqlite", "other", "browser.sqlite", hist_bytes),
            ("payload.lnk", "binary", "windows.artefacts", lnk_bytes),
            ("$I0001.bin", "binary", "windows.artefacts", rec_bytes),
        ]

        async with app.router.lifespan_context(app):
            async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
                c_id = (
                    await client.post(
                        "/api/v1/cases",
                        json={"title": "Case 01 — Windows Endpoint Lab Investigation", "authority": "LAB-CHARTER-01", "scope": "Synthetic LAB-WIN11-01 artefacts"},
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c01-case"},
                    )
                ).json()["id"]
                await client.post(
                    f"/api/v1/cases/{c_id}/memberships",
                    json={"subject": "lab_reviewer", "role": "reviewer"},
                    headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c01-rev"},
                )

                evidence_records = []
                for idx, (fname, stype, mid, raw) in enumerate(fixtures, start=1):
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
                                    "source_identifier": "LAB-WIN11-01",
                                    "acquisition_tool": "lab-synthetic-generator",
                                    "acquisition_tool_version": "1.0.0",
                                    "acquisition_authority": "LAB-CHARTER-01",
                                },
                            },
                            headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": f"idem-c01-res-{idx}"},
                        )
                    ).json()
                    await client.put(ev["upload_url"], content=raw, headers={"Authorization": f"Bearer {owner_tok}"})
                    fin = (
                        await client.post(
                            f"/api/v1/cases/{c_id}/evidence/{ev['id']}/finalize",
                            json={"upload_session_id": ev["upload_session_id"]},
                            headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": f"idem-c01-fin-{idx}"},
                        )
                    ).json()
                    await client.post(
                        f"/api/v1/cases/{c_id}/runs",
                        json={"evidence_id": ev["id"], "method_id": mid, "method_version": "1.0.0", "parameters": {}},
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": f"idem-c01-run-{idx}"},
                    )
                    evidence_records.append({"filename": fname, "method_id": mid, "sha256": sha, "size_bytes": len(raw), "object_key": fin["object_key"], "evidence_id": ev["id"]})

                km = KeyManager(settings.kms_key_id)
                await process_outbox_batch(app.state.session_factory, app.state.vault, km, settings.checkpoint_dir, batch_size=50)

                arts = (await client.get(f"/api/v1/cases/{c_id}/artefacts", headers={"Authorization": f"Bearer {owner_tok}"})).json()
                events = (await client.get(f"/api/v1/cases/{c_id}/events", headers={"Authorization": f"Bearer {owner_tok}"})).json()

                finding = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/findings",
                        json={
                            "claim": "Synthetic endpoint sequence observed: logon (4624), process creation (4688), Chromium URL visit, LNK metadata, and Recycle Bin $I deletion.",
                            "classification": "observed_fact",
                            "source_artefact_ids": [a["id"] for a in arts],
                            "rationale": "Correlated across 4 verified lab artefacts on LAB-WIN11-01.",
                            "competing_explanations": ["Automated administrative scripting or benign user download/deletion."],
                        },
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c01-find"},
                    )
                ).json()
                await client.post(
                    f"/api/v1/cases/{c_id}/findings/{finding['id']}/review",
                    json={"decision": "approved", "reason": "Independent automated lab verification (not human legal sign-off)", "revision": 1},
                    headers={"Authorization": f"Bearer {reviewer_tok}", "Idempotency-Key": "idem-c01-appr"},
                )
                rep = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/reports",
                        json={"title": "Case 01 Lab Report", "finding_ids": [finding["id"]]},
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c01-rep"},
                    )
                ).json()

                # Verify first evidence custody manifest offline
                m0 = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/evidence/{evidence_records[0]['evidence_id']}/export-manifest",
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c01-exp0"},
                    )
                ).json()
                v_file = settings.local_vault_dir / "vault" / evidence_records[0]["object_key"]
                custody_ok, custody_errs = verify_manifest_dict(m0, v_file)
                assert custody_ok, custody_errs

                # Export PDF + bind & verify offline with tools/verify_report.py logic
                pdf_bytes = build_forensic_pdf([f"Case 01 Report: {rep['title']}", f"Manifest: {rep['manifest_hash']}", f"Events: {len(events)}"])
                pdf_file = tmp / "case01_report.pdf"
                pdf_file.write_bytes(pdf_bytes)
                rep["export_binding"] = build_signed_export_binding(
                    key_manager=km,
                    report_id=rep["id"],
                    manifest_hash=rep["manifest_hash"],
                    document_format="pdf",
                    document_bytes=pdf_bytes,
                )
                rep_ok, rep_errs = verify_report_dict(rep, pdf_file)
                assert rep_ok, rep_errs

                return {
                    "case_title": "Case 01 — Windows Endpoint Lab Investigation",
                    "evidence_inventory": [{k: r[k] for k in ("filename", "method_id", "sha256", "size_bytes")} for r in evidence_records],
                    "artefacts_extracted": len(arts),
                    "timeline_events": len(events),
                    "event_types": sorted({e["event_type"] for e in events}),
                    "custody_manifest_verified_offline": custody_ok,
                    "signed_pdf_report_verified_offline": rep_ok,
                    "pdf_size_bytes": len(pdf_bytes),
                    "human_investigator_signoff": "PENDING (automated lab execution only)",
                }


if __name__ == "__main__":
    print(json.dumps(asyncio.run(run_investigation()), indent=2))
