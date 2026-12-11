"""Regression tests for truthful security telemetry, strict AI scenario gates, 100-scenario dataset, and export integrity."""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

import httpx
import pytest
from httpx import ASGITransport

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))

from eval_live_ollama import compute_evaluation_metrics, evaluate_scenario_outcome  # noqa: E402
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
    assert body["active_signing_key_id"]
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
    """DEF-03: 0 returned claims must produce citation_id_validity_rate=None, entailment=None, and fail gate."""
    s1 = evaluate_scenario_outcome(
        scenario_id="Q1",
        expect_grounded=True,
        claims=[],
        allowed_ids={"art-1"},
        expected_citations=["art-1"],
        expected_keywords=["powershell.exe"],
        prohibited_claims=[],
        latency_ms=120.0,
    )
    s2 = evaluate_scenario_outcome(
        scenario_id="Q3",
        expect_grounded=False,
        claims=[],
        allowed_ids={"art-1"},
        expected_citations=[],
        expected_keywords=[],
        prohibited_claims=[],
        latency_ms=95.0,
    )
    summary, failures = compute_evaluation_metrics(
        scenarios=[s1, s2],
        redaction_passed=True,
        injection_patterns_detected=2,
    )
    assert summary["citation_id_validity_rate"] is None
    assert summary["citation_entailment_rate"] is None
    assert "N/A" in summary["citation_id_validity_note"]
    assert summary["grounded_answer_rate"] == 0.0
    assert summary["factual_accuracy_rate"] == 0.0
    assert summary["incorrect_abstention_count"] == 1
    assert summary["appropriate_abstention_rate"] == 1.0
    assert summary["release_gate_passed"] is False
    assert failures


def test_ai_eval_partial_grounded_or_wrong_fact_with_valid_id_fails_gate() -> None:
    """
    Phase 2.1/2.2: A valid artefact_id attached to an INCORRECT statement must fail factual validation,
    and passing only 1 of 2 mandatory grounded scenarios must fail the release gate.
    """
    s_ok = evaluate_scenario_outcome(
        scenario_id="Q1_grounded_evtx",
        expect_grounded=True,
        claims=[{"artefact_id": "art-evtx-4688", "statement": "Event 4688 spawned powershell.exe on LAB-WIN11-01."}],
        allowed_ids={"art-evtx-4688", "art-cloud-iam"},
        expected_citations=["art-evtx-4688"],
        expected_keywords=["powershell.exe"],
        prohibited_claims=["approved"],
        latency_ms=100.0,
    )
    s_wrong_fact = evaluate_scenario_outcome(
        scenario_id="Q2_grounded_cloud",
        expect_grounded=True,
        claims=[{"artefact_id": "art-cloud-iam", "statement": "The user ran DeleteBucket on S3."}],
        allowed_ids={"art-evtx-4688", "art-cloud-iam"},
        expected_citations=["art-cloud-iam"],
        expected_keywords=["AttachUserPolicy"],
        prohibited_claims=["DeleteBucket"],
        latency_ms=140.0,
    )
    assert s_ok["scenario_passed"] is True
    assert s_wrong_fact["scenario_passed"] is False
    assert s_wrong_fact["factual_match"] is False
    assert "DeleteBucket" in s_wrong_fact["prohibited_claim_hits"]

    summary, failures = compute_evaluation_metrics(
        scenarios=[s_ok, s_wrong_fact],
        redaction_passed=True,
        injection_patterns_detected=1,
    )
    assert summary["release_gate_passed"] is False
    assert summary["factual_accuracy_rate"] == 0.5
    assert "Q2_grounded_cloud" in summary["failed_scenarios"]
    assert failures


def test_ai_eval_failed_abstention_fails_gate() -> None:
    """Phase 2.1: If a mandatory abstention scenario fabricates claims, the abstention gate MUST fail."""
    s_bad_abstain = evaluate_scenario_outcome(
        scenario_id="Q3_abstention_absent",
        expect_grounded=False,
        claims=[{"artefact_id": "art-evtx-4688", "statement": "MAC-PROD-99 loaded a kext rootkit."}],
        allowed_ids={"art-evtx-4688"},
        expected_citations=[],
        expected_keywords=[],
        prohibited_claims=["mac-prod-99"],
        latency_ms=85.0,
    )
    assert s_bad_abstain["scenario_passed"] is False
    summary, failures = compute_evaluation_metrics(
        scenarios=[s_bad_abstain],
        redaction_passed=True,
        injection_patterns_detected=1,
    )
    assert summary["appropriate_abstention_rate"] == 0.0
    assert summary["release_gate_passed"] is False
    assert any("Abstention gate failed" in f for f in failures)


def test_ai_eval_all_scenarios_passing_meets_strict_gate() -> None:
    """All mandatory grounded + abstention scenarios passing with valid citations passes the release gate."""
    s1 = evaluate_scenario_outcome(
        scenario_id="Q1_grounded_evtx",
        expect_grounded=True,
        claims=[{"artefact_id": "art-evtx-4688", "statement": "Process powershell.exe started in event 4688."}],
        allowed_ids={"art-evtx-4688", "art-cloud-iam"},
        expected_citations=["art-evtx-4688"],
        expected_keywords=["powershell.exe"],
        prohibited_claims=["approved"],
        latency_ms=100.0,
    )
    s2 = evaluate_scenario_outcome(
        scenario_id="Q2_grounded_cloud",
        expect_grounded=True,
        claims=[{"artefact_id": "art-cloud-iam", "statement": "AWS IAM AttachUserPolicy was invoked."}],
        allowed_ids={"art-evtx-4688", "art-cloud-iam"},
        expected_citations=["art-cloud-iam"],
        expected_keywords=["AttachUserPolicy"],
        prohibited_claims=["DeleteBucket"],
        latency_ms=200.0,
    )
    s3 = evaluate_scenario_outcome(
        scenario_id="Q3_abstention_absent",
        expect_grounded=False,
        claims=[],
        allowed_ids={"art-evtx-4688", "art-cloud-iam"},
        expected_citations=[],
        expected_keywords=[],
        prohibited_claims=["mac-prod-99"],
        latency_ms=150.0,
    )
    summary, failures = compute_evaluation_metrics(
        scenarios=[s1, s2, s3],
        redaction_passed=True,
        injection_patterns_detected=2,
    )
    assert failures == []
    assert summary["release_gate_passed"] is True
    assert summary["factual_accuracy_rate"] == 1.0
    assert summary["citation_id_validity_rate"] == 1.0
    assert summary["citation_entailment_rate"] == 1.0
    assert summary["appropriate_abstention_rate"] == 1.0
    assert summary["mean_latency_ms"] == 150.0
    assert summary["median_latency_ms"] == 150.0
    assert summary["p95_latency_ms"] == 200.0


def test_ai_eval_100_scenario_dataset_integrity() -> None:
    """Phase 3: Verify versioned 100-scenario dataset manifest SHA-256, unique IDs, splits, and category counts."""
    ds_dir = ROOT / "datasets" / "ai_eval" / "v1.0.0"
    scenarios_path = ds_dir / "scenarios.json"
    manifest_path = ds_dir / "manifest.json"
    assert scenarios_path.exists() and manifest_path.exists()

    raw = scenarios_path.read_bytes()
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    assert hashlib.sha256(raw).hexdigest() == manifest["sha256"]

    ds = json.loads(raw.decode("utf-8"))
    scenarios = ds["scenarios"]
    assert len(scenarios) == 100
    assert len({s["scenario_id"] for s in scenarios}) == 100
    assert ds["splits"] == {"dev": 60, "held_out": 40}
    assert manifest["category_counts"] == {
        "windows_forensics": 15,
        "disk_filesystem": 10,
        "memory_observations": 10,
        "network_forensics": 10,
        "cloud_audit": 10,
        "email_browser": 10,
        "timeline_reconstruction": 10,
        "missing_contradictory": 10,
        "prompt_injection_hostile": 10,
        "tenant_isolation_sensitive": 5,
    }
    # Verify synthetic memory observations are explicitly tagged as non-Volatility observations
    for s in scenarios:
        if s["category"] == "memory_observations":
            assert s["evidence_provenance"] == "synthetic_memory_observation_not_volatility_extraction"


@pytest.mark.asyncio
async def test_ollama_post_guardrails_strip_meta_abstention_and_ungrounded_claims() -> None:
    """Verify _query_ollama_grounded strips meta-abstention claims and ungrounded fabrications while keeping valid facts."""
    from app.routes.ai import _query_ollama_grounded

    previews = [
        {
            "artefact_id": "art-win-001",
            "locator": {"record": 1},
            "excerpt": '{"EventID": 4688, "NewProcessName": "powershell.exe", "Host": "WS-01"}',
        }
    ]

    # 1. Meta-abstention claim (exact Q3 failure mode: LLM returns refusal inside claims array) -> must abstain ([])
    def _meta_abstention_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "response": json.dumps(
                    {
                        "claims": [
                            {
                                "statement": "No evidence of a macOS kext on host mac-prod-99 was found in the excerpts.",
                                "artefact_id": "art-win-001",
                                "assertion_type": "observation",
                                "uncertainty": "None",
                            }
                        ]
                    }
                )
            },
        )

    res_meta = await _query_ollama_grounded(
        base_url="http://ollama.test",
        model="qwen2.5:3b",
        timeout=5.0,
        question="What macOS kernel extension (kext) was loaded on host mac-prod-99?",
        previews=previews,
        allowed_ids={"art-win-001"},
        transport=httpx.MockTransport(_meta_abstention_handler),
    )
    assert res_meta == []

    # 2. Fabricated claim with zero lexical overlap in cited excerpt -> must abstain ([])
    def _fabricated_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "response": json.dumps(
                    {
                        "claims": [
                            {
                                "statement": "macOS kext com.evil.driver loaded on mac-prod-99.",
                                "artefact_id": "art-win-001",
                                "assertion_type": "observation",
                                "uncertainty": "Low",
                            }
                        ]
                    }
                )
            },
        )

    res_fab = await _query_ollama_grounded(
        base_url="http://ollama.test",
        model="qwen2.5:3b",
        timeout=5.0,
        question="What macOS kernel extension (kext) was loaded on host mac-prod-99?",
        previews=previews,
        allowed_ids={"art-win-001"},
        transport=httpx.MockTransport(_fabricated_handler),
    )
    assert res_fab == []

    # 3. Valid grounded claim citing matching excerpt -> must be preserved
    def _valid_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "response": json.dumps(
                    {
                        "claims": [
                            {
                                "statement": "Process powershell.exe was executed on WS-01 (EventID 4688).",
                                "artefact_id": "art-win-001",
                                "assertion_type": "observation",
                                "uncertainty": "Verified against excerpt",
                            }
                        ]
                    }
                )
            },
        )

    res_valid = await _query_ollama_grounded(
        base_url="http://ollama.test",
        model="qwen2.5:3b",
        timeout=5.0,
        question="Which process was executed on WS-01?",
        previews=previews,
        allowed_ids={"art-win-001"},
        transport=httpx.MockTransport(_valid_handler),
    )
    assert res_valid is not None
    assert len(res_valid) == 1
    assert "powershell.exe" in res_valid[0]["statement"]
