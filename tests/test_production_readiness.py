"""Production readiness security tests: fail-closed config, method/AI gates, 5-role RBAC matrix, and 1-byte tampering."""

from __future__ import annotations

import base64
import copy
import hashlib
import json
import sys
from pathlib import Path
from typing import Any

import httpx
import pytest
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat
from httpx import ASGITransport
from pydantic import ValidationError

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "services" / "api"))
sys.path.insert(0, str(ROOT / "tools"))

from app.config import Settings, get_settings  # noqa: E402
from app.crypto import jcs_canonicalize, sha256_hex  # noqa: E402
from tests.conftest import mint_token  # noqa: E402
from verify_report import verify_report_dict  # noqa: E402


def _valid_prod_kwargs() -> dict[str, Any]:
    return {
        "environment": "production",
        "database_url": "postgresql+asyncpg://app_runtime:secret@postgres:5432/forensicnexus",
        "auth_mode": "oidc",
        "oidc_issuer": "https://idp.example.org/realms/forensicnexus",
        "oidc_audience": "forensicnexus-api",
        "oidc_jwks_url": "https://idp.example.org/realms/forensicnexus/protocol/openid-connect/certs",
        "vault_backend": "s3",
        "s3_endpoint": "https://s3.internal.example.org",
        "s3_access_key": "prod-access-key",
        "s3_secret_key": "prod-secret-key",
        "kms_key_id": "prod-ed25519-kms-2026",
        "custody_signing_private_key_b64": base64.b64encode(b"0" * 32).decode("ascii"),
        "cors_origins": ["https://forensics.example.org"],
    }


def test_production_settings_valid_defaults_fail_closed() -> None:
    """Valid production settings must default to AI disabled and unvalidated methods disabled."""
    s = Settings(**_valid_prod_kwargs())
    assert s.environment == "production"
    assert s.cloud_ai_enabled is False
    assert s.ai_enabled_in_production is False
    assert s.allow_unvalidated_methods_in_production is False


@pytest.mark.parametrize(
    "override,expected_fragment",
    [
        ({"auth_mode": "dev_local_jwks"}, "auth_mode='oidc'"),
        ({"oidc_issuer": "http://insecure.example.org/realms/fn"}, "HTTPS OIDC_ISSUER"),
        ({"oidc_jwks_url": "http://insecure.example.org/jwks"}, "HTTPS OIDC_ISSUER"),
        ({"database_url": "sqlite+aiosqlite:///./dev.db"}, "PostgreSQL"),
        ({"vault_backend": "local_worm"}, "S3 Object Lock"),
        ({"s3_access_key": ""}, "S3_ACCESS_KEY"),
        ({"kms_key_id": "local-ed25519-v1"}, "default development KMS_KEY_ID"),
        ({"custody_signing_private_key_b64": ""}, "CUSTODY_SIGNING_PRIVATE_KEY_B64"),
        ({"cors_origins": ["*"]}, "wildcard '*'"),
    ],
)
def test_production_settings_reject_insecure_configurations(override: dict[str, Any], expected_fragment: str) -> None:
    """Production startup must fail closed when any mandatory security invariant is violated."""
    kwargs = {**_valid_prod_kwargs(), **override}
    with pytest.raises(ValidationError) as exc_info:
        Settings(**kwargs)
    assert expected_fragment in str(exc_info.value)


async def _bootstrap_case_with_evidence(
    client: httpx.AsyncClient, owner_tok: str
) -> tuple[str, str]:
    """Create a case, upload verified evidence, and return (case_id, evidence_id)."""
    hdr = {"Authorization": f"Bearer {owner_tok}"}
    case_resp = await client.post(
        "/api/v1/cases",
        headers={**hdr, "Idempotency-Key": "prod-test-case-1"},
        json={
            "title": "Production Hardening Verification Case",
            "authority": "AUTH-PROD-001",
            "scope": "Automated production gate verification.",
            "retention_days": 365,
        },
    )
    assert case_resp.status_code == 201, case_resp.text
    case_id = case_resp.json()["id"]

    payload = b"ForensicNexus production verification evidence payload\n"
    digest = hashlib.sha256(payload).hexdigest()

    ev_resp = await client.post(
        f"/api/v1/cases/{case_id}/evidence",
        headers={**hdr, "Idempotency-Key": "prod-test-ev-1"},
        json={
            "source": {
                "source_type": "log_export",
                "source_identifier": "host-log.txt",
                "acquisition_tool": "forensicnexus-test",
                "acquisition_tool_version": "1.0.0",
                "acquisition_authority": "AUTH-PROD-001",
            },
            "filename": "host-log.txt",
            "expected_sha256": digest,
            "expected_size_bytes": len(payload),
        },
    )
    assert ev_resp.status_code == 201, ev_resp.text
    ev_data = ev_resp.json()
    ev_id = ev_data["id"]
    upload_url = ev_data["upload_url"]
    session_id = ev_data["upload_session_id"]

    up_resp = await client.put(upload_url, headers=hdr, content=payload)
    assert up_resp.status_code == 200, up_resp.text

    fin_resp = await client.post(
        f"/api/v1/cases/{case_id}/evidence/{ev_id}/finalize",
        headers={**hdr, "Idempotency-Key": "prod-test-fin-1"},
        json={"upload_session_id": session_id},
    )
    assert fin_resp.status_code == 200, fin_resp.text
    assert fin_resp.json()["status"] == "verified"
    return case_id, ev_id


@pytest.mark.asyncio
async def test_production_gates_block_unvalidated_methods_and_ai_by_default(test_app) -> None:
    """In production mode, unvalidated forensic adapters and AI inference must fail closed with 403."""
    owner_tok = mint_token("owner_prod")
    base_settings = get_settings()
    prod_gate_settings = Settings.model_construct(
        **{
            **base_settings.model_dump(),
            "environment": "production",
            "ai_enabled_in_production": False,
            "allow_unvalidated_methods_in_production": False,
            "cloud_ai_enabled": False,
        }
    )

    async with test_app.router.lifespan_context(test_app):
        async with httpx.AsyncClient(transport=ASGITransport(app=test_app), base_url="http://test") as client:
            case_id, ev_id = await _bootstrap_case_with_evidence(client, owner_tok)
            hdr = {"Authorization": f"Bearer {owner_tok}"}

            # Override settings to production for route gate enforcement while retaining test JWKS verification
            test_app.dependency_overrides[get_settings] = lambda: prod_gate_settings
            try:
                # 1. Blocked/unvalidated adapter (memory.volatility3) MUST be rejected with 403
                vol_resp = await client.post(
                    f"/api/v1/cases/{case_id}/runs",
                    headers={**hdr, "Idempotency-Key": "prod-vol-run"},
                    json={"evidence_id": ev_id, "method_id": "memory.volatility3"},
                )
                assert vol_resp.status_code == 403
                assert vol_resp.json()["type"] == "https://forensicnexus.org/errors/method-disabled-in-production"

                # 2. Validated adapter (file.metadata) MUST remain permitted (202)
                meta_resp = await client.post(
                    f"/api/v1/cases/{case_id}/runs",
                    headers={**hdr, "Idempotency-Key": "prod-meta-run"},
                    json={"evidence_id": ev_id, "method_id": "file.metadata"},
                )
                assert meta_resp.status_code == 202

                # 3. AI query MUST be rejected by default in production with 403
                ai_resp = await client.post(
                    f"/api/v1/cases/{case_id}/ai/query",
                    headers=hdr,
                    json={
                        "question": "Summarise observed artefacts",
                        "provider_preference": "local",
                        "bounded_source_ids": ["nonexistent-art"],
                    },
                )
                assert ai_resp.status_code == 403
                assert ai_resp.json()["type"] == "https://forensicnexus.org/errors/ai-disabled-in-production"
            finally:
                test_app.dependency_overrides.pop(get_settings, None)


@pytest.mark.asyncio
async def test_five_role_rbac_negative_matrix_and_non_member_masking(test_app) -> None:
    """Verify 5-role RBAC enforcement and 404 non-member masking across sensitive endpoints."""
    owner_tok = mint_token("rbac_owner")
    examiner_tok = mint_token("rbac_examiner")
    reviewer_tok = mint_token("rbac_reviewer")
    auditor_tok = mint_token("rbac_auditor")
    outsider_tok = mint_token("rbac_outsider")

    async with test_app.router.lifespan_context(test_app):
        async with httpx.AsyncClient(transport=ASGITransport(app=test_app), base_url="http://test") as client:
            case_id, ev_id = await _bootstrap_case_with_evidence(client, owner_tok)
            owner_hdr = {"Authorization": f"Bearer {owner_tok}"}

            # Assign distinct case roles
            for idx, (sub, role) in enumerate(
                [
                    ("rbac_examiner", "examiner"),
                    ("rbac_reviewer", "reviewer"),
                    ("rbac_auditor", "auditor"),
                ],
                start=1,
            ):
                m_resp = await client.post(
                    f"/api/v1/cases/{case_id}/memberships",
                    headers={**owner_hdr, "Idempotency-Key": f"rbac-member-{idx}"},
                    json={"subject": sub, "role": role},
                )
                assert m_resp.status_code in (200, 201)

            # 1. Outsider gets 404 across every case-scoped endpoint (existence masking)
            out_hdr = {"Authorization": f"Bearer {outsider_tok}"}
            for path in [
                f"/api/v1/cases/{case_id}",
                f"/api/v1/cases/{case_id}/evidence",
                f"/api/v1/cases/{case_id}/runs",
                f"/api/v1/cases/{case_id}/artefacts",
                f"/api/v1/cases/{case_id}/events",
                f"/api/v1/cases/{case_id}/findings",
                f"/api/v1/cases/{case_id}/reports",
                f"/api/v1/cases/{case_id}/ai/policy",
            ]:
                r = await client.get(path, headers=out_hdr)
                assert r.status_code == 404, f"Expected 404 for outsider on {path}, got {r.status_code}"

            # 2. Auditor cannot download/preview raw evidence or queue analysis runs
            aud_hdr = {"Authorization": f"Bearer {auditor_tok}"}
            prev_resp = await client.get(f"/api/v1/cases/{case_id}/evidence/{ev_id}/preview", headers=aud_hdr)
            assert prev_resp.status_code == 403
            aud_run = await client.post(
                f"/api/v1/cases/{case_id}/runs",
                headers={**aud_hdr, "Idempotency-Key": "aud-run-deny"},
                json={"evidence_id": ev_id, "method_id": "file.metadata"},
            )
            assert aud_run.status_code == 403

            # 3. Examiner cannot place legal holds or generate signed reports
            ex_hdr = {"Authorization": f"Bearer {examiner_tok}"}
            hold_resp = await client.post(
                f"/api/v1/cases/{case_id}/evidence/{ev_id}/hold",
                headers={**ex_hdr, "Idempotency-Key": "ex-hold-deny"},
                json={"reason": "Unauthorised examiner hold attempt"},
            )
            assert hold_resp.status_code == 403
            rep_resp = await client.post(
                f"/api/v1/cases/{case_id}/reports",
                headers={**ex_hdr, "Idempotency-Key": "ex-rep-deny"},
                json={"title": "Unauthorised Report", "finding_ids": ["f-1"]},
            )
            assert rep_resp.status_code == 403

            # 4. Reviewer cannot queue analysis runs
            rev_hdr = {"Authorization": f"Bearer {reviewer_tok}"}
            rev_run = await client.post(
                f"/api/v1/cases/{case_id}/runs",
                headers={**rev_hdr, "Idempotency-Key": "rev-run-deny"},
                json={"evidence_id": ev_id, "method_id": "file.metadata"},
            )
            assert rev_run.status_code == 403


def test_offline_report_verifier_rejects_one_byte_tampering_and_wrong_key() -> None:
    """Verify Ed25519 report signature passes unmodified and fails on 1-byte tamper or wrong public key."""
    priv = Ed25519PrivateKey.generate()
    wrong_priv = Ed25519PrivateKey.generate()

    content = {
        "title": "Tamper Resistance Verification Report",
        "template_version": "1.0",
        "case_id": "case-tamper-001",
        "generated_by": "owner_prod",
        "generated_at": "2026-12-11T17:00:00+00:00",
        "limitations": "Synthetic test report.",
        "methods_used": [],
        "approved_findings": [
            {
                "id": "find-001",
                "revision": 1,
                "author": "examiner_1",
                "reviewer": "reviewer_1",
                "body": {"claim": "Observed powershell.exe execution at 10:00Z"},
            }
        ],
    }
    manifest_hash = sha256_hex(jcs_canonicalize(content))
    signature_b64 = base64.b64encode(priv.sign(manifest_hash.encode("ascii"))).decode("ascii")
    pub_b64 = base64.b64encode(priv.public_key().public_bytes(Encoding.Raw, PublicFormat.Raw)).decode("ascii")
    wrong_pub_b64 = base64.b64encode(wrong_priv.public_key().public_bytes(Encoding.Raw, PublicFormat.Raw)).decode(
        "ascii"
    )

    bundle = {
        "id": "rep-001",
        "title": content["title"],
        "manifest_hash": manifest_hash,
        "signature_b64": signature_b64,
        "key_id": "test-key-v1",
        "public_keys": {"test-key-v1": pub_b64},
        "content": content,
    }

    # 1. Valid unmodified bundle MUST pass
    ok, errs = verify_report_dict(bundle)
    assert ok is True, f"Valid bundle failed verification: {errs}"

    # 2. Single-character (1-byte) tampering in claim MUST fail
    tampered = copy.deepcopy(bundle)
    tampered["content"]["approved_findings"][0]["body"]["claim"] = "Observed powershell.exe execution at 10:01Z"
    ok_t, errs_t = verify_report_dict(tampered)
    assert ok_t is False
    assert any("mismatch" in e.lower() for e in errs_t)

    # 3. Wrong public key MUST fail signature verification
    wrong_key_bundle = copy.deepcopy(bundle)
    wrong_key_bundle["public_keys"]["test-key-v1"] = wrong_pub_b64
    ok_k, errs_k = verify_report_dict(wrong_key_bundle)
    assert ok_k is False
    assert any("signature" in e.lower() for e in errs_k)

    # 4. Revoked signing key MUST fail verification
    revoked_bundle = copy.deepcopy(bundle)
    revoked_bundle["revoked_key_ids"] = ["test-key-v1"]
    ok_r, errs_r = verify_report_dict(revoked_bundle)
    assert ok_r is False
    assert any("revoked" in e.lower() for e in errs_r)
