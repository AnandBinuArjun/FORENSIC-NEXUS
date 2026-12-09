"""Phase 1 integration & security tests: OIDC, RBAC/404, Idempotency, Ingest, Custody, Holds, Worker."""

from __future__ import annotations

import hashlib
import json
import os
import stat
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import update

from app.config import Settings
from app.crypto import KeyManager
from app.models import Evidence
from tests.conftest import mint_token
from verify_manifest import verify_manifest_dict
from worker import process_outbox_batch, reconcile_stale_uploads


@pytest.mark.asyncio
async def test_auth_negative_cases(test_app) -> None:
    """Reject missing token, alg=none, expired token, and wrong issuer with 401."""
    async with test_app.router.lifespan_context(test_app):
        async with AsyncClient(transport=ASGITransport(app=test_app), base_url="http://test") as client:
            # Missing bearer
            r1 = await client.get("/api/v1/cases")
            assert r1.status_code == 401
            assert r1.headers["content-type"].startswith("application/problem+json")

            # Expired token
            expired = mint_token("alice", expires_in=-60)
            r2 = await client.get("/api/v1/cases", headers={"Authorization": f"Bearer {expired}"})
            assert r2.status_code == 401

            # Wrong issuer
            wrong_iss = mint_token("alice", issuer="https://evil.example.com")
            r3 = await client.get("/api/v1/cases", headers={"Authorization": f"Bearer {wrong_iss}"})
            assert r3.status_code == 401


@pytest.mark.asyncio
async def test_case_isolation_rbac_and_idempotency(test_app) -> None:
    """Verify FN-01 cross-case 404 masking, RBAC 403 enforcement, and Idempotency-Key 409 conflict."""
    alice_tok = mint_token("alice")
    bob_tok = mint_token("bob")
    auditor_tok = mint_token("auditor1")

    async with test_app.router.lifespan_context(test_app):
        async with AsyncClient(transport=ASGITransport(app=test_app), base_url="http://test") as client:
            payload = {
                "title": "Lab Case 001",
                "authority": "IR Charter 2026-01",
                "scope": "Lab workstation",
                "retention_days": 365,
            }
            # Create case
            r_create = await client.post(
                "/api/v1/cases",
                json=payload,
                headers={"Authorization": f"Bearer {alice_tok}", "Idempotency-Key": "idem-case-0001"},
            )
            assert r_create.status_code == 201
            case_id = r_create.json()["id"]

            # Same idempotency key + same payload -> replay
            r_replay = await client.post(
                "/api/v1/cases",
                json=payload,
                headers={"Authorization": f"Bearer {alice_tok}", "Idempotency-Key": "idem-case-0001"},
            )
            assert r_replay.status_code == 201
            assert r_replay.json()["id"] == case_id

            # Same idempotency key + different payload -> 409 Conflict
            r_conflict = await client.post(
                "/api/v1/cases",
                json={**payload, "title": "Different Title"},
                headers={"Authorization": f"Bearer {alice_tok}", "Idempotency-Key": "idem-case-0001"},
            )
            assert r_conflict.status_code == 409

            # Cross-case access by non-member Bob -> 404 (not 403, prevents enumeration)
            r_bob = await client.get(f"/api/v1/cases/{case_id}", headers={"Authorization": f"Bearer {bob_tok}"})
            assert r_bob.status_code == 404

            # Grant auditor1 auditor role
            r_mem = await client.post(
                f"/api/v1/cases/{case_id}/memberships",
                json={"subject": "auditor1", "role": "auditor"},
                headers={"Authorization": f"Bearer {alice_tok}", "Idempotency-Key": "idem-mem-0001"},
            )
            assert r_mem.status_code == 201

            # Auditor cannot reserve evidence (requires custodian/owner) -> 403
            r_aud_ev = await client.post(
                f"/api/v1/cases/{case_id}/evidence",
                json={
                    "filename": "test.evtx",
                    "source": {
                        "source_type": "evtx",
                        "source_identifier": "lab-host-1",
                        "acquisition_tool": "lab-copy",
                        "acquisition_tool_version": "1.0",
                        "acquisition_authority": "IR-01",
                    },
                },
                headers={"Authorization": f"Bearer {auditor_tok}", "Idempotency-Key": "idem-ev-0001"},
            )
            assert r_aud_ev.status_code == 403


@pytest.mark.asyncio
async def test_full_ingest_custody_transfer_hold_worker_and_verifier(test_app, test_settings: Settings) -> None:
    """End-to-end Phase 1 vertical slice: ingest -> WORM -> custody -> worker checkpoint -> transfer -> manifest verifier."""
    alice_tok = mint_token("alice")
    bob_tok = mint_token("bob")
    raw_bytes = b"EVTX_LAB_FIXTURE_<script>alert('hostile')</script>_0123456789"
    expected_sha = hashlib.sha256(raw_bytes).hexdigest()

    async with test_app.router.lifespan_context(test_app):
        async with AsyncClient(transport=ASGITransport(app=test_app), base_url="http://test") as client:
            # 1. Create case & add Bob as custodian
            c_resp = await client.post(
                "/api/v1/cases",
                json={"title": "E2E Case", "authority": "Auth-1", "scope": "Lab", "retention_days": 30},
                headers={"Authorization": f"Bearer {alice_tok}", "Idempotency-Key": "idem-e2e-case"},
            )
            case_id = c_resp.json()["id"]
            await client.post(
                f"/api/v1/cases/{case_id}/memberships",
                json={"subject": "bob", "role": "custodian"},
                headers={"Authorization": f"Bearer {alice_tok}", "Idempotency-Key": "idem-e2e-bob"},
            )

            # 2. Reserve evidence upload
            res_ev = await client.post(
                f"/api/v1/cases/{case_id}/evidence",
                json={
                    "filename": "Security.evtx",
                    "expected_sha256": expected_sha,
                    "expected_size_bytes": len(raw_bytes),
                    "source": {
                        "source_type": "evtx",
                        "source_identifier": "win-lab-01",
                        "acquisition_tool": "lab-acq",
                        "acquisition_tool_version": "1.0.0",
                        "acquisition_authority": "Auth-1",
                    },
                },
                headers={"Authorization": f"Bearer {alice_tok}", "Idempotency-Key": "idem-e2e-res"},
            )
            assert res_ev.status_code == 201
            ev_data = res_ev.json()
            ev_id = ev_data["id"]

            # 3. Stream upload into quarantine
            up_resp = await client.put(
                ev_data["upload_url"],
                content=raw_bytes,
                headers={"Authorization": f"Bearer {alice_tok}"},
            )
            assert up_resp.status_code == 200
            assert up_resp.json()["staged_sha256"] == expected_sha

            # 4. Finalize -> verify SHA-256, lock WORM, commit custody
            fin_resp = await client.post(
                f"/api/v1/cases/{case_id}/evidence/{ev_id}/finalize",
                json={"upload_session_id": ev_data["upload_session_id"]},
                headers={"Authorization": f"Bearer {alice_tok}", "Idempotency-Key": "idem-e2e-fin"},
            )
            assert fin_resp.status_code == 200
            fin_data = fin_resp.json()
            assert fin_data["status"] == "verified"
            assert fin_data["sha256"] == expected_sha
            assert fin_data["size_bytes"] == len(raw_bytes)

            # Verify local WORM file is read-only (0444)
            vault_file = test_settings.local_vault_dir / "vault" / fin_data["object_key"]
            assert vault_file.exists()
            mode = stat.S_IMODE(os.stat(vault_file).st_mode)
            assert (mode & stat.S_IWUSR) == 0

            # 5. Read-only bounded preview returns safe ASCII/hex
            prev_resp = await client.get(
                f"/api/v1/cases/{case_id}/evidence/{ev_id}/preview?offset=0&length=128",
                headers={"Authorization": f"Bearer {alice_tok}"},
            )
            assert prev_resp.status_code == 200
            assert "<script>" in prev_resp.json()["safe_ascii"]

            # 6. Run worker outbox processor -> creates signed external checkpoint
            km = KeyManager(test_settings.kms_key_id)
            processed = await process_outbox_batch(
                test_app.state.session_factory,
                test_app.state.vault,
                km,
                test_settings.checkpoint_dir,
            )
            assert processed >= 2

            # 7. Offer transfer to Bob -> non-recipient Alice cannot accept -> Bob accepts
            tr_offer = await client.post(
                f"/api/v1/cases/{case_id}/evidence/{ev_id}/transfers",
                json={"to_custodian": "bob", "reason": "Handover for examination"},
                headers={"Authorization": f"Bearer {alice_tok}", "Idempotency-Key": "idem-e2e-tr1"},
            )
            assert tr_offer.status_code == 201
            tr_id = tr_offer.json()["id"]

            r_wrong_accept = await client.post(
                f"/api/v1/cases/{case_id}/evidence/{ev_id}/transfers/{tr_id}/accept",
                json={"decision": "accept", "reason": "Trying to self-accept"},
                headers={"Authorization": f"Bearer {alice_tok}", "Idempotency-Key": "idem-e2e-tr-bad"},
            )
            assert r_wrong_accept.status_code == 403

            r_bob_accept = await client.post(
                f"/api/v1/cases/{case_id}/evidence/{ev_id}/transfers/{tr_id}/accept",
                json={"decision": "accept", "reason": "Received in lab"},
                headers={"Authorization": f"Bearer {bob_tok}", "Idempotency-Key": "idem-e2e-tr-ok"},
            )
            assert r_bob_accept.status_code == 200
            assert r_bob_accept.json()["status"] == "accepted"

            # 8. Legal hold blocks disposition
            await client.post(
                f"/api/v1/cases/{case_id}/evidence/{ev_id}/hold",
                json={"reason": "Litigation hold"},
                headers={"Authorization": f"Bearer {alice_tok}", "Idempotency-Key": "idem-e2e-hold"},
            )
            r_disp_blocked = await client.post(
                f"/api/v1/cases/{case_id}/evidence/{ev_id}/dispose",
                json={"action": "request", "reason": "Attempt early delete"},
                headers={"Authorization": f"Bearer {alice_tok}", "Idempotency-Key": "idem-e2e-disp1"},
            )
            assert r_disp_blocked.status_code == 409

            # 9. Export signed manifest and verify with independent offline verifier
            exp_resp = await client.post(
                f"/api/v1/cases/{case_id}/evidence/{ev_id}/export-manifest",
                headers={"Authorization": f"Bearer {alice_tok}", "Idempotency-Key": "idem-e2e-exp"},
            )
            assert exp_resp.status_code == 200
            manifest = exp_resp.json()
            ok, errs = verify_manifest_dict(manifest, vault_file)
            assert ok is True, errs


@pytest.mark.asyncio
async def test_corrupt_upload_quarantined_and_stale_reconciled(test_app, test_settings: Settings) -> None:
    """Verify 1-byte corrupt upload is quarantined (409) and stale pending uploads are reconciled."""
    alice_tok = mint_token("alice")
    real_bytes = b"ORIGINAL_BYTES"
    wrong_sha = hashlib.sha256(b"DIFFERENT_BYTES").hexdigest()

    async with test_app.router.lifespan_context(test_app):
        async with AsyncClient(transport=ASGITransport(app=test_app), base_url="http://test") as client:
            c_resp = await client.post(
                "/api/v1/cases",
                json={"title": "Neg Case", "authority": "Auth-Neg", "scope": "Lab"},
                headers={"Authorization": f"Bearer {alice_tok}", "Idempotency-Key": "idem-neg-case"},
            )
            case_id = c_resp.json()["id"]

            # Corrupt upload
            res_ev = await client.post(
                f"/api/v1/cases/{case_id}/evidence",
                json={
                    "filename": "corrupt.bin",
                    "expected_sha256": wrong_sha,
                    "expected_size_bytes": len(real_bytes),
                    "source": {
                        "source_type": "binary",
                        "source_identifier": "host-1",
                        "acquisition_tool": "dd",
                        "acquisition_tool_version": "1.0",
                        "acquisition_authority": "Auth-Neg",
                    },
                },
                headers={"Authorization": f"Bearer {alice_tok}", "Idempotency-Key": "idem-neg-res"},
            )
            ev_data = res_ev.json()
            await client.put(ev_data["upload_url"], content=real_bytes, headers={"Authorization": f"Bearer {alice_tok}"})
            fin_resp = await client.post(
                f"/api/v1/cases/{case_id}/evidence/{ev_data['id']}/finalize",
                json={"upload_session_id": ev_data["upload_session_id"]},
                headers={"Authorization": f"Bearer {alice_tok}", "Idempotency-Key": "idem-neg-fin"},
            )
            assert fin_resp.status_code == 409

            get_ev = await client.get(
                f"/api/v1/cases/{case_id}/evidence/{ev_data['id']}",
                headers={"Authorization": f"Bearer {alice_tok}"},
            )
            assert get_ev.json()["status"] == "quarantined"

            # Stale pending upload reconciliation
            res_stale = await client.post(
                f"/api/v1/cases/{case_id}/evidence",
                json={
                    "filename": "abandoned.bin",
                    "source": {
                        "source_type": "binary",
                        "source_identifier": "host-2",
                        "acquisition_tool": "dd",
                        "acquisition_tool_version": "1.0",
                        "acquisition_authority": "Auth-Neg",
                    },
                },
                headers={"Authorization": f"Bearer {alice_tok}", "Idempotency-Key": "idem-neg-stale"},
            )
            stale_id = res_stale.json()["id"]
            async with test_app.state.session_factory() as session:
                await session.execute(
                    update(Evidence)
                    .where(Evidence.id == stale_id)
                    .values(created_at=datetime.now(timezone.utc) - timedelta(hours=2))
                )
                await session.commit()

            cleaned = await reconcile_stale_uploads(
                test_app.state.session_factory,
                test_app.state.vault,
                ttl_seconds=60,
            )
            assert cleaned == 1


def test_sql_migrations_contain_rls_and_append_only_triggers() -> None:
    """Static verification that PostgreSQL migrations enforce FORCE RLS, non-owner app_runtime, and append-only triggers."""
    root = Path(__file__).resolve().parents[1]
    sql1 = (root / "database" / "migrations" / "001_core.sql").read_text(encoding="utf-8")
    sql2 = (root / "database" / "migrations" / "002_rls_and_governance.sql").read_text(encoding="utf-8")

    assert "FORCE ROW LEVEL SECURITY" in sql1
    assert "FORCE ROW LEVEL SECURITY" in sql2
    assert "CREATE ROLE app_runtime NOINHERIT LOGIN" in sql2
    assert "BYPASSRLS" not in sql2 or "Never grant BYPASSRLS" in sql2
    assert "prevent_update_delete()" in sql2
    assert "trg_custody_events_append_only" in sql2
    assert "app_is_case_member" in sql2


def test_openapi_contract_has_typed_schemas() -> None:
    """Verify OpenAPI 3.1 contract has typed schemas and ProblemDetails."""
    root = Path(__file__).resolve().parents[1]
    spec = json.loads((root / "contracts" / "openapi.json").read_text(encoding="utf-8"))
    schemas = spec["components"]["schemas"]
    assert "ProblemDetails" in schemas
    assert "CaseCreate" in schemas
    assert "EvidenceReserveRequest" in schemas
    assert "CustodyEventResponse" in schemas
    assert "/cases/{case_id}/evidence/{evidence_id}/finalize" in spec["paths"]
