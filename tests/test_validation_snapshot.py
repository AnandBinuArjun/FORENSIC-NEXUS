"""Regression tests for the Trust Centre validation snapshot generator (fail-closed, deterministic)."""

from __future__ import annotations

import importlib.util
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GEN = ROOT / "scripts" / "website" / "generate_validation_snapshot.py"


def _mod():
    spec = importlib.util.spec_from_file_location("gen_snapshot", GEN)
    assert spec and spec.loader
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def test_committed_snapshot_is_fresh_and_valid() -> None:
    proc = subprocess.run([sys.executable, str(GEN), "--check"], cwd=str(ROOT), capture_output=True, text=True)
    assert proc.returncode == 0, proc.stderr
    assert "VALIDATION_SNAPSHOT_CHECK_PASSED" in proc.stdout


def test_snapshot_never_emits_production_validated_and_covers_all_gates() -> None:
    m = _mod()
    snap = m.build_snapshot()
    assert m.validate_snapshot(snap) == []
    statuses = {c["display_status"] for c in snap["controls"]}
    assert "PRODUCTION_VALIDATED" not in statuses
    ids = {c["control_id"] for c in snap["controls"]}
    assert {f"G-{i:02d}" for i in range(1, 25)} <= ids
    assert {"REQ-DSK-01", "REQ-ENT-03"} <= ids


def test_open_gates_are_not_promoted() -> None:
    m = _mod()
    by_id = {c["control_id"]: c for c in m.build_snapshot()["controls"]}
    assert by_id["G-15"]["display_status"] == "BLOCKED"
    assert by_id["G-09"]["display_status"] == "PARTIAL"
    assert by_id["REQ-DSK-01"]["display_status"] == "IMPLEMENTED_UNVERIFIED"
    assert by_id["G-11"]["display_status"] == "PENDING_INDEPENDENT_REVIEW"


def test_validator_rejects_ci_passed_without_commit_and_forged_production() -> None:
    m = _mod()
    snap = m.build_snapshot()
    bad = json.loads(json.dumps(snap))
    bad["controls"][0]["display_status"] = "CI_PASSED"
    bad["controls"][0]["tested_commit"] = None
    assert any("tested_commit" in e for e in m.validate_snapshot(bad))
    bad2 = json.loads(json.dumps(snap))
    bad2["controls"][1]["display_status"] = "PRODUCTION_VALIDATED"
    assert any("PRODUCTION_VALIDATED" in e for e in m.validate_snapshot(bad2))
