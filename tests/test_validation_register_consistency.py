"""Regression tests for cross-register validation consistency."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDITOR = ROOT / "scripts" / "validation" / "audit_validation_registers.py"


def test_validation_registers_audit_passes() -> None:
    proc = subprocess.run(
        [sys.executable, str(AUDITOR)],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, f"Audit failed:\nSTDOUT: {proc.stdout}\nSTDERR: {proc.stderr}"
    assert "VALIDATION_REGISTERS_AUDIT_PASSED" in proc.stdout
