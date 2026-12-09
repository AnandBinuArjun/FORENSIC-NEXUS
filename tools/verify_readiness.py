#!/usr/bin/env python3
"""Automated static security, licence, and hygiene audit for ForensicNexus production readiness."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FORBIDDEN_EXTS = {".raw", ".e01", ".mem", ".pcap"}


def check_no_shell_true() -> list[str]:
    import ast

    errs: list[str] = []
    for base in (ROOT / "services", ROOT / "tools"):
        for py in base.rglob("*.py"):
            if py.name == "verify_readiness.py":
                continue
            tree = ast.parse(py.read_text(encoding="utf-8", errors="ignore"), filename=str(py))
            for node in ast.walk(tree):
                if isinstance(node, ast.Call):
                    for kw in node.keywords:
                        if kw.arg == "shell" and isinstance(kw.value, ast.Constant) and kw.value.value is True:
                            errs.append(f"Disallowed shell=True call in {py.relative_to(ROOT)}:{node.lineno}")
    return errs


def check_no_raw_html_ui() -> list[str]:
    errs: list[str] = []
    web_src = ROOT / "apps" / "web" / "src"
    if web_src.exists():
        for f in web_src.rglob("*"):
            if f.suffix in (".ts", ".tsx", ".js", ".jsx"):
                text = f.read_text(encoding="utf-8", errors="ignore")
                if "dangerouslySetInnerHTML" in text:
                    errs.append(f"Disallowed dangerouslySetInnerHTML found in {f.relative_to(ROOT)}")
    return errs


def check_no_secrets_or_evidence_files() -> list[str]:
    errs: list[str] = []
    for p in ROOT.rglob("*"):
        if any(part in ("node_modules", ".next", ".pytest_cache", "__pycache__") for part in p.parts):
            continue
        if p.is_file():
            if p.name == ".env":
                errs.append(f"Secret file .env found in workspace: {p.relative_to(ROOT)}")
            if p.suffix.lower() in FORBIDDEN_EXTS:
                errs.append(f"Forbidden raw evidence file in repo: {p.relative_to(ROOT)}")
    return errs


def check_sbom_valid() -> list[str]:
    sbom_path = ROOT / "docs" / "sbom.cdx.json"
    if not sbom_path.exists():
        return ["Missing docs/sbom.cdx.json"]
    doc = json.loads(sbom_path.read_text(encoding="utf-8"))
    if doc.get("bomFormat") != "CycloneDX" or not doc.get("components"):
        return ["Invalid or empty CycloneDX SBOM"]
    return []


def check_sql_rls() -> list[str]:
    errs: list[str] = []
    for sql in sorted((ROOT / "database" / "migrations").glob("*.sql")):
        text = sql.read_text(encoding="utf-8")
        if "FORCE ROW LEVEL SECURITY" not in text:
            errs.append(f"Migration {sql.name} missing FORCE ROW LEVEL SECURITY")
    return errs


def main() -> int:
    errors = (
        check_no_shell_true()
        + check_no_raw_html_ui()
        + check_no_secrets_or_evidence_files()
        + check_sbom_valid()
        + check_sql_rls()
    )
    if errors:
        print("READINESS AUDIT FAILED:", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        return 1
    print("READINESS STATIC AUDIT PASSED: 0 shell=True, 0 dangerouslySetInnerHTML, 0 secrets/evidence files, valid SBOM, FORCE RLS in all migrations.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
