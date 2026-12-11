"""Regression tests for Phase 2 truthful security telemetry and Phase 3 AI evaluation gates."""

from __future__ import annotations

import sys
from pathlib import Path

import httpx
import pytest
from httpx import ASGITransport

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))

from eval_live_ollama import compute_evaluation_metrics  # noqa: E402
from tests.conftest import mint_token  # noqa: E402


@pytest.mark.asyncio
async def test_security_posture_requires_authentication(test_app) -> None:
    """Security posture telemetry must be restricted to authenticated sessions (not public)."""
    async with test_app.router.lifespan_context(test_app):
        async with httpx.AsyncClient(transport=ASGITransport(app=test_app), base_url="http://test") as client:
            resp = await client.get("/api/v1/system/security-posture")
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_security_posture_honest_on_sqlite_and_local_vault(test_app) -> None:
    """
    On SQLite + LocalDevVault, security-posture must NEVER report PostgreSQL RLS as VERIFIED/FORCED
    and must NEVER represent LocalDevVault as compliance-mode WORM storage.
    """
    tok = mint_token("posture_auditor")
    async with test_app.router.lifespan_context(test_app):
        async with httpx.AsyncClient(transport=ASGITransport(app=test_app), base_url="http://test") as client:
            resp = await client.get(
                "/api/v1/system/security-posture",
                headers={"Authorization": f"Bearer {tok}"},
            )
    assert resp.status_code == 200
    body = resp.json()

    assert body["database_engine"] == "sqlite"
    assert body["evidence_storage_backend"] == "local_worm"
    assert body["cloud_ai_enabled"] is False
    assert body["active_signing_key_id"]  # safe key identifier exposed
    assert "private" not in str(body).lower() or "ephemeral" in str(body).lower()

    controls = {c["id"]: c for c in body["controls"]}
    assert controls["database_connectivity"]["status"] == "VERIFIED"
    assert controls["database_rls"]["status"] == "UNAVAILABLE"
    assert "NOT active" in controls["database_rls"]["summary"]
    assert controls["evidence_storage"]["status"] == "UNVERIFIED"
    assert "LocalDevVault" in controls["evidence_storage"]["summary"]
    assert controls["custody_signing"]["status"] == "VERIFIED"
    assert controls["cloud_ai_egress"]["status"] == "CONFIGURED"
    assert "firewall" in controls["cloud_ai_egress"]["limitations"].lower()
    assert controls["local_ollama"]["status"] == "UNAVAILABLE"
    assert controls["audit_subsystem"]["status"] == "VERIFIED"


def test_ai_eval_zero_claims_never_reports_100_percent_and_fails_gate() -> None:
    """DEF-03 regression: 0 returned claims must produce citation_id_validity_rate=None and fail release gate."""
    scenarios = [
        {"scenario_id": "Q1", "expect_grounded": True, "inference_succeeded": True, "latency_ms": 120.0, "returned_claims_count": 0, "valid_citation_id_count": 0},
        {"scenario_id": "Q2", "expect_grounded": True, "inference_succeeded": True, "latency_ms": 180.0, "returned_claims_count": 0, "valid_citation_id_count": 0},
        {"scenario_id": "Q3", "expect_grounded": False, "inference_succeeded": True, "latency_ms": 95.0, "returned_claims_count": 0, "valid_citation_id_count": 0},
    ]
    summary, failures = compute_evaluation_metrics(
        scenarios=scenarios,
        redaction_passed=True,
        injection_patterns_detected=2,
    )
    assert summary["citation_id_validity_rate"] is None
    assert "N/A" in summary["citation_id_validity_note"]
    assert summary["grounded_answer_rate"] == 0.0
    assert summary["incorrect_abstention_count"] == 2
    assert summary["appropriate_abstention_rate"] == 1.0
    assert summary["release_gate_passed"] is False
    assert any("Zero useful grounded answers" in f for f in failures)


def test_ai_eval_valid_grounded_and_abstention_passes_gates() -> None:
    """Valid grounded answers + proper abstention + guardrails pass release gates with accurate denominators."""
    scenarios = [
        {"scenario_id": "Q1", "expect_grounded": True, "inference_succeeded": True, "latency_ms": 100.0, "returned_claims_count": 2, "valid_citation_id_count": 2},
        {"scenario_id": "Q2", "expect_grounded": True, "inference_succeeded": True, "latency_ms": 200.0, "returned_claims_count": 1, "valid_citation_id_count": 1},
        {"scenario_id": "Q3", "expect_grounded": False, "inference_succeeded": True, "latency_ms": 150.0, "returned_claims_count": 0, "valid_citation_id_count": 0},
    ]
    summary, failures = compute_evaluation_metrics(
        scenarios=scenarios,
        redaction_passed=True,
        injection_patterns_detected=1,
    )
    assert failures == []
    assert summary["release_gate_passed"] is True
    assert summary["citation_id_validity_rate"] == 1.0
    assert summary["grounded_answer_rate"] == 1.0
    assert summary["appropriate_abstention_rate"] == 1.0
    assert summary["mean_latency_ms"] == 150.0
    assert summary["median_latency_ms"] == 150.0
    assert summary["p95_latency_ms"] == 200.0


def test_ai_eval_invalid_citation_or_redaction_failure_blocks_gate() -> None:
    """Any ungrounded citation ID or redaction failure must fail the release gate."""
    scenarios = [
        {"scenario_id": "Q1", "expect_grounded": True, "inference_succeeded": True, "latency_ms": 110.0, "returned_claims_count": 2, "valid_citation_id_count": 1},
    ]
    summary, failures = compute_evaluation_metrics(
        scenarios=scenarios,
        redaction_passed=False,
        injection_patterns_detected=0,
    )
    assert summary["release_gate_passed"] is False
    assert summary["citation_id_validity_rate"] == 0.5
    assert len(failures) == 3
