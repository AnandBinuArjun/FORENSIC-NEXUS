#!/usr/bin/env python3
"""
Phase 6 Task 9: Reproducible Authorised Lab Investigation 05 — Cloud Account Forensics.
Ingests deterministic synthetic AWS CloudTrail JSON and Azure Activity JSONL audit exports
through ForensicNexus, executes cloud.audit, validates timeline events and entity knowledge
graph edges, distinguishes suspicious indicators from confirmed compromise, and verifies
custody and signed PDF/DOCX reports offline.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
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


async def run_investigation() -> dict[str, object]:
    with tempfile.TemporaryDirectory(prefix="fn_case05_") as td:
        tmp = Path(td)
        settings = Settings(
            environment="test",
            database_url=f"sqlite:///{(tmp / 'case05.db').as_posix()}",
            auth_mode="dev_local_jwks",
            local_vault_dir=tmp / "vault",
            checkpoint_dir=tmp / "checkpoints",
            kms_key_id="lab-case05-ed25519-v1",
        )
        app = create_app(settings)
        idp = get_dev_idp()
        owner_tok = idp.issue_token("lab_owner", issuer=settings.oidc_issuer, audience=settings.oidc_audience)
        reviewer_tok = idp.issue_token("lab_reviewer", issuer=settings.oidc_issuer, audience=settings.oidc_audience)

        aws_bytes = json.dumps(
            {
                "Records": [
                    {
                        "eventTime": "2026-12-01T10:00:00Z",
                        "eventSource": "signin.amazonaws.com",
                        "eventName": "ConsoleLogin",
                        "sourceIPAddress": "198.51.100.77",
                        "userIdentity": {"arn": "arn:aws:iam::000000000000:user/lab-svc"},
                    },
                    {
                        "eventTime": "2026-12-01T10:03:20Z",
                        "eventSource": "iam.amazonaws.com",
                        "eventName": "AttachUserPolicy",
                        "sourceIPAddress": "198.51.100.77",
                        "userIdentity": {"arn": "arn:aws:iam::000000000000:user/lab-svc"},
                    },
                    {
                        "eventTime": "2026-12-01T10:05:45Z",
                        "eventSource": "s3.amazonaws.com",
                        "eventName": "PutBucketPolicy",
                        "sourceIPAddress": "198.51.100.77",
                        "userIdentity": {"arn": "arn:aws:iam::000000000000:user/lab-svc"},
                    },
                ]
            }
        ).encode("utf-8")

        azure_bytes = (
            json.dumps(
                {
                    "time": "2026-12-01T10:08:10Z",
                    "operationName": "Microsoft.Authorization/roleAssignments/write",
                    "caller": "lab-svc@example.invalid",
                    "resourceId": "/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/lab-rg",
                }
            )
            + "\n"
        ).encode("utf-8")

        fixtures = [
            ("aws_cloudtrail.json", aws_bytes),
            ("azure_activity.jsonl", azure_bytes),
        ]

        async with app.router.lifespan_context(app):
            async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
                c_id = (
                    await client.post(
                        "/api/v1/cases",
                        json={"title": "Case 05 — Cloud Account Forensics Lab", "authority": "LAB-CHARTER-05", "scope": "Synthetic AWS CloudTrail & Azure Activity exports"},
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c05-case"},
                    )
                ).json()["id"]
                await client.post(
                    f"/api/v1/cases/{c_id}/memberships",
                    json={"subject": "lab_reviewer", "role": "reviewer"},
                    headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c05-rev"},
                )

                ev_records = []
                for idx, (fname, raw) in enumerate(fixtures, start=1):
                    sha = hashlib.sha256(raw).hexdigest()
                    ev = (
                        await client.post(
                            f"/api/v1/cases/{c_id}/evidence",
                            json={
                                "filename": fname,
                                "expected_sha256": sha,
                                "expected_size_bytes": len(raw),
                                "source": {
                                    "source_type": "log_export",
                                    "source_identifier": "LAB-CLOUD-EXPORT-01",
                                    "acquisition_tool": "lab-synthetic-cloud-exporter",
                                    "acquisition_tool_version": "1.0.0",
                                    "acquisition_authority": "LAB-CHARTER-05",
                                },
                            },
                            headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": f"idem-c05-res-{idx}"},
                        )
                    ).json()
                    await client.put(ev["upload_url"], content=raw, headers={"Authorization": f"Bearer {owner_tok}"})
                    fin = (
                        await client.post(
                            f"/api/v1/cases/{c_id}/evidence/{ev['id']}/finalize",
                            json={"upload_session_id": ev["upload_session_id"]},
                            headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": f"idem-c05-fin-{idx}"},
                        )
                    ).json()
                    await client.post(
                        f"/api/v1/cases/{c_id}/runs",
                        json={"evidence_id": ev["id"], "method_id": "cloud.audit", "method_version": "1.0.0", "parameters": {}},
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": f"idem-c05-run-{idx}"},
                    )
                    ev_records.append({"filename": fname, "sha256": sha, "size_bytes": len(raw), "object_key": fin["object_key"], "evidence_id": ev["id"]})

                km = KeyManager(settings.kms_key_id)
                await process_outbox_batch(app.state.session_factory, app.state.vault, km, settings.checkpoint_dir, batch_size=50)

                arts = (await client.get(f"/api/v1/cases/{c_id}/artefacts", headers={"Authorization": f"Bearer {owner_tok}"})).json()
                events = (await client.get(f"/api/v1/cases/{c_id}/events", headers={"Authorization": f"Bearer {owner_tok}"})).json()
                graph = (await client.get(f"/api/v1/cases/{c_id}/graph", headers={"Authorization": f"Bearer {owner_tok}"})).json()

                finding = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/findings",
                        json={
                            "claim": "Suspicious privilege-modification sequence observed in synthetic cloud exports (ConsoleLogin -> AttachUserPolicy -> PutBucketPolicy -> Azure roleAssignments/write); requires change-ticket correlation before confirming unauthorised compromise.",
                            "classification": "observed_fact",
                            "source_artefact_ids": [a["id"] for a in arts],
                            "rationale": f"Normalised {len(arts)} cloud audit records and {len(graph.get('edges', []))} identity-to-resource graph edges.",
                            "competing_explanations": ["Authorised emergency IAM/RBAC change window not yet cross-referenced against ticketing records."],
                        },
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c05-find"},
                    )
                ).json()
                await client.post(
                    f"/api/v1/cases/{c_id}/findings/{finding['id']}/review",
                    json={"decision": "approved", "reason": "Automated lab verification (not human legal sign-off)", "revision": 1},
                    headers={"Authorization": f"Bearer {reviewer_tok}", "Idempotency-Key": "idem-c05-appr"},
                )
                rep = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/reports",
                        json={"title": "Case 05 Cloud Account Forensics Lab Report", "finding_ids": [finding["id"]]},
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c05-rep"},
                    )
                ).json()

                m0 = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/evidence/{ev_records[0]['evidence_id']}/export-manifest",
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c05-exp"},
                    )
                ).json()
                custody_ok, custody_errs = verify_manifest_dict(m0, settings.local_vault_dir / "vault" / ev_records[0]["object_key"])
                assert custody_ok, custody_errs

                lines = [
                    f"Case 05 Report: {rep['title']}",
                    f"Manifest Hash: {rep['manifest_hash']}",
                    f"Artefacts: {len(arts)} | Timeline Events: {len(events)} | Graph Edges: {len(graph.get('edges', []))}",
                ]
                pdf_bytes = build_forensic_pdf(lines)
                docx_bytes = build_forensic_docx("Case 05 Cloud Account Forensics Lab Report", lines)
                pdf_file, docx_file = tmp / "case05.pdf", tmp / "case05.docx"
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
                    "case_title": "Case 05 — Cloud Account Forensics Lab",
                    "evidence_inventory": [{k: r[k] for k in ("filename", "sha256", "size_bytes")} for r in ev_records],
                    "artefacts_extracted": len(arts),
                    "timeline_events": len(events),
                    "event_types": sorted({e["event_type"] for e in events}),
                    "graph_nodes": len(graph.get("nodes", [])),
                    "graph_edges": len(graph.get("edges", [])),
                    "custody_manifest_verified_offline": custody_ok,
                    "signed_pdf_verified_offline": pdf_ok,
                    "signed_docx_verified_offline": docx_ok,
                    "human_investigator_signoff": "PENDING (automated lab execution only)",
                }


if __name__ == "__main__":
    print(json.dumps(asyncio.run(run_investigation()), indent=2))
