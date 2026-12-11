"""Regression tests for the ForensicNexus Website Documentation & Learning Academy platform."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VALIDATOR = ROOT / "scripts" / "documentation" / "validate_website_docs.py"
OPENAPI_SUMMARY = ROOT / "apps" / "website" / "content" / "documentation" / "openapi-summary.json"
LLMS_TXT = ROOT / "apps" / "website" / "public" / "llms.txt"


def test_website_documentation_validator_passes() -> None:
    proc = subprocess.run(
        [sys.executable, str(VALIDATOR)],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, f"Validator failed:\nSTDOUT: {proc.stdout}\nSTDERR: {proc.stderr}"
    assert "WEBSITE_DOCS_VALIDATION_PASSED" in proc.stdout


def test_openapi_summary_has_real_endpoints_and_no_drift() -> None:
    data = json.loads(OPENAPI_SUMMARY.read_text(encoding="utf-8"))
    assert data["endpoint_count"] >= 20
    assert data["endpoint_count"] == len(data["endpoints"])
    paths = {ep["path"] for ep in data["endpoints"]}
    assert "/cases" in paths
    assert "/cases/{case_id}/evidence" in paths
    assert "/cases/{case_id}/audit" in paths


def test_llms_txt_includes_docs_academy_and_honest_release_state() -> None:
    text = LLMS_TXT.read_text(encoding="utf-8")
    assert "Zero published GitHub Releases exist yet" not in text
    for expected in ("/docs", "/docs/api", "/learn", "/help", "/compare", "v0.1.0-alpha"):
        assert expected in text
