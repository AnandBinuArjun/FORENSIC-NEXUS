#!/usr/bin/env python3
"""
Phase 6 Task 6: Reproducible Authorised Lab Investigation 02 — Disk Forensics.
Constructs a deterministic synthetic FAT12 RAW disk image containing an active file
and a deleted (0xE5) root directory entry, ingests it through ForensicNexus, runs
file.metadata and (when Sleuth Kit `fls` is installed) 3x deterministic disk.sleuthkit,
produces signed PDF & DOCX reports, and verifies custody and report bindings offline.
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


def build_synthetic_fat12_image() -> bytes:
    """Create a deterministic 64 KiB FAT12 RAW disk image with 1 active and 1 deleted file."""
    sector_size = 512
    total_sectors = 128  # 64 KiB
    img = bytearray(sector_size * total_sectors)

    # Boot sector (BPB)
    img[0:3] = b"\xeb\x3c\x90"
    img[3:11] = b"FNEXLAB "
    struct.pack_into("<HBHBHHBHHHII", img, 11, 512, 1, 1, 2, 16, total_sectors, 0xF0, 1, 18, 2, 0, 0)
    img[38] = 0x29
    struct.pack_into("<I", img, 39, 0x20261210)
    img[43:54] = b"FNEX_LAB_02"
    img[54:62] = b"FAT12   "
    img[510:512] = b"\x55\xaa"

    # FAT1 (sector 1) and FAT2 (sector 2): clusters 2 and 3 marked EOF (0xFFF)
    fat = bytearray(sector_size)
    fat[0:3] = b"\xf0\xff\xff"
    # Cluster 2 = 0xFFF, Cluster 3 = 0x000 (freed/deleted)
    fat[3] = 0xFF
    fat[4] = 0x0F
    fat[5] = 0x00
    img[sector_size : sector_size * 2] = fat
    img[sector_size * 2 : sector_size * 3] = fat

    # Root directory (sector 3, 16 entries * 32 bytes = 512 bytes)
    root_off = sector_size * 3
    active_content = b"ForensicNexus Case 02 active lab note.\n"
    deleted_content = b"Deleted lab staging indicator: staging.example.invalid\n"

    # Entry 0: Active file NOTES.TXT at cluster 2
    entry0 = bytearray(32)
    entry0[0:11] = b"NOTES   TXT"
    entry0[11] = 0x20
    struct.pack_into("<HH", entry0, 26, 2, 0)
    struct.pack_into("<I", entry0, 28, len(active_content))
    img[root_off : root_off + 32] = entry0

    # Entry 1: Deleted file ?ECRET.TXT (0xE5 marker) pointing to cluster 3
    entry1 = bytearray(32)
    entry1[0:11] = b"\xe5ECRET  TXT"
    entry1[11] = 0x20
    struct.pack_into("<HH", entry1, 26, 3, 0)
    struct.pack_into("<I", entry1, 28, len(deleted_content))
    img[root_off + 32 : root_off + 64] = entry1

    # Data area starts at sector 4 (cluster 2 = sector 4, cluster 3 = sector 5)
    img[sector_size * 4 : sector_size * 4 + len(active_content)] = active_content
    img[sector_size * 5 : sector_size * 5 + len(deleted_content)] = deleted_content
    return bytes(img)


async def run_investigation() -> dict[str, object]:
    with tempfile.TemporaryDirectory(prefix="fn_case02_") as td:
        tmp = Path(td)
        settings = Settings(
            environment="test",
            database_url=f"sqlite:///{(tmp / 'case02.db').as_posix()}",
            auth_mode="dev_local_jwks",
            local_vault_dir=tmp / "vault",
            checkpoint_dir=tmp / "checkpoints",
            kms_key_id="lab-case02-ed25519-v1",
        )
        app = create_app(settings)
        idp = get_dev_idp()
        owner_tok = idp.issue_token("lab_owner", issuer=settings.oidc_issuer, audience=settings.oidc_audience)
        reviewer_tok = idp.issue_token("lab_reviewer", issuer=settings.oidc_issuer, audience=settings.oidc_audience)

        raw_img = build_synthetic_fat12_image()
        sha = hashlib.sha256(raw_img).hexdigest()
        fls_path = shutil.which("fls")

        async with app.router.lifespan_context(app):
            async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
                c_id = (
                    await client.post(
                        "/api/v1/cases",
                        json={"title": "Case 02 — Disk Forensics Lab Investigation", "authority": "LAB-CHARTER-02", "scope": "Synthetic FAT12 RAW disk image"},
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c02-case"},
                    )
                ).json()["id"]
                await client.post(
                    f"/api/v1/cases/{c_id}/memberships",
                    json={"subject": "lab_reviewer", "role": "reviewer"},
                    headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c02-rev"},
                )

                ev = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/evidence",
                        json={
                            "filename": "lab_fat12_disk.dd",
                            "expected_sha256": sha,
                            "expected_size_bytes": len(raw_img),
                            "source": {
                                "source_type": "disk_image",
                                "source_identifier": "LAB-DISK-FAT12-01",
                                "acquisition_tool": "lab-synthetic-fat12-generator",
                                "acquisition_tool_version": "1.0.0",
                                "acquisition_authority": "LAB-CHARTER-02",
                            },
                        },
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c02-res"},
                    )
                ).json()
                await client.put(ev["upload_url"], content=raw_img, headers={"Authorization": f"Bearer {owner_tok}"})
                fin = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/evidence/{ev['id']}/finalize",
                        json={"upload_session_id": ev["upload_session_id"]},
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c02-fin"},
                    )
                ).json()

                # Always run file.metadata; run disk.sleuthkit 3x to record actual tool status or determinism
                await client.post(
                    f"/api/v1/cases/{c_id}/runs",
                    json={"evidence_id": ev["id"], "method_id": "file.metadata", "method_version": "1.0.0", "parameters": {}},
                    headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c02-meta"},
                )
                sk_run_ids = []
                for i in range(1, 4):
                    r = (
                        await client.post(
                            f"/api/v1/cases/{c_id}/runs",
                            json={"evidence_id": ev["id"], "method_id": "disk.tsk_fls", "method_version": "1.0.0", "parameters": {}},
                            headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": f"idem-c02-sk-{i}"},
                        )
                    ).json()
                    sk_run_ids.append(r["id"])

                km = KeyManager(settings.kms_key_id)
                await process_outbox_batch(app.state.session_factory, app.state.vault, km, settings.checkpoint_dir, batch_size=50)

                arts = (await client.get(f"/api/v1/cases/{c_id}/artefacts", headers={"Authorization": f"Bearer {owner_tok}"})).json()
                runs = (await client.get(f"/api/v1/cases/{c_id}/runs", headers={"Authorization": f"Bearer {owner_tok}"})).json()
                sk_runs = [r for r in runs if r["id"] in sk_run_ids]
                sk_statuses = [r["status"] for r in sk_runs]

                finding = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/findings",
                        json={
                            "claim": "Synthetic 64 KiB FAT12 RAW image ingested with verified SHA-256; file metadata extracted and Sleuth Kit status recorded.",
                            "classification": "observed_fact",
                            "source_artefact_ids": [a["id"] for a in arts],
                            "rationale": f"Verified acquisition hash {sha}; Sleuth Kit binary present={bool(fls_path)}.",
                            "competing_explanations": ["Synthetic laboratory image for deterministic method verification."],
                        },
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c02-find"},
                    )
                ).json()
                await client.post(
                    f"/api/v1/cases/{c_id}/findings/{finding['id']}/review",
                    json={"decision": "approved", "reason": "Automated lab verification (not human legal sign-off)", "revision": 1},
                    headers={"Authorization": f"Bearer {reviewer_tok}", "Idempotency-Key": "idem-c02-appr"},
                )
                rep = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/reports",
                        json={"title": "Case 02 Disk Forensics Lab Report", "finding_ids": [finding["id"]]},
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c02-rep"},
                    )
                ).json()

                m0 = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/evidence/{ev['id']}/export-manifest",
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c02-exp"},
                    )
                ).json()
                v_file = settings.local_vault_dir / "vault" / fin["object_key"]
                custody_ok, custody_errs = verify_manifest_dict(m0, v_file)
                assert custody_ok, custody_errs

                lines = [
                    f"Case 02 Report: {rep['title']}",
                    f"Evidence SHA-256: {sha}",
                    f"Manifest Hash: {rep['manifest_hash']}",
                    f"Sleuth Kit Available: {bool(fls_path)} (statuses={sk_statuses})",
                ]
                pdf_bytes = build_forensic_pdf(lines)
                docx_bytes = build_forensic_docx("Case 02 Disk Forensics Lab Report", lines)
                pdf_file = tmp / "case02_report.pdf"
                docx_file = tmp / "case02_report.docx"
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
                    "case_title": "Case 02 — Disk Forensics Lab Investigation",
                    "evidence_filename": "lab_fat12_disk.dd",
                    "evidence_sha256": sha,
                    "evidence_size_bytes": len(raw_img),
                    "sleuthkit_fls_path": fls_path,
                    "sleuthkit_run_statuses_3x": sk_statuses,
                    "artefacts_extracted": len(arts),
                    "custody_manifest_verified_offline": custody_ok,
                    "signed_pdf_verified_offline": pdf_ok,
                    "signed_docx_verified_offline": docx_ok,
                    "human_investigator_signoff": "PENDING (automated lab execution only)",
                }


if __name__ == "__main__":
    print(json.dumps(asyncio.run(run_investigation()), indent=2))
