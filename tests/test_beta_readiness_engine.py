"""Regression tests for the ForensicNexus Evidence-Driven Beta Readiness Engine."""

from __future__ import annotations

import importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ENGINE_PATH = ROOT / "scripts" / "validation" / "assess_beta_readiness.py"


def _load_engine():
    spec = importlib.util.spec_from_file_location("assess_beta_readiness", ENGINE_PATH)
    assert spec and spec.loader
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_beta_readiness_engine_reports_honest_alpha_with_explicit_blockers() -> None:
    mod = _load_engine()
    res = mod.evaluate_readiness()
    assert res["recommended_maturity_stage"] == "Alpha"
    assert res["beta_eligible"] is False
    assert res["stable_eligible"] is False
    assert res["gates_total"] == 24
    assert res["gates_passed"] == 16
    assert res["gates_open"] == 8
    assert res["documented_pages"] >= 26
    assert res["openapi_endpoints"] == 27
    # Must explicitly surface open Beta blockers rather than collapsing them
    blockers_text = "\n".join(res["beta_blockers"])
    for expected in ("G-09", "G-10", "G-14", "REQ-DSK-01", "REQ-ENT-03", "clean_machine_tested"):
        assert expected in blockers_text
