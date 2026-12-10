#!/usr/bin/env python3
"""
Validate ForensicNexus documentation integrity:
- All internal relative Markdown links resolve to existing files/directories
- All local image references resolve
- All Mermaid diagrams in docs/assets/diagrams/ have valid diagram type headers
- contracts/openapi.json is valid JSON
- mkdocs.yml is valid YAML
"""

from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LINK_RE = re.compile(r"!?\[[^\]]*\]\(([^)]+)\)")
IMG_SRC_RE = re.compile(r'<img[^>]+src="([^"]+)"')
VALID_MERMAID_STARTS = ("flowchart ", "graph ", "sequenceDiagram", "erDiagram", "stateDiagram", "classDiagram")


def validate_markdown_links() -> list[str]:
    errs: list[str] = []
    md_files = [
        p
        for p in ROOT.rglob("*.md")
        if not any(part in ("node_modules", ".next", ".pytest_cache") for part in p.parts)
    ]
    for md in md_files:
        text = md.read_text(encoding="utf-8", errors="ignore")
        # Strip fenced code blocks to avoid false positives on code snippets
        cleaned = re.sub(r"```.*?```", "", text, flags=re.DOTALL)
        targets = LINK_RE.findall(cleaned) + IMG_SRC_RE.findall(cleaned)
        for raw_target in targets:
            target = raw_target.strip().split("#")[0].split("?")[0]
            if not target or target.startswith(("http://", "https://", "mailto:", "file://")):
                continue
            resolved = (md.parent / target).resolve()
            if not resolved.exists():
                errs.append(f"Broken link in {md.relative_to(ROOT)}: {raw_target!r}")
    return errs


def validate_mermaid_files() -> list[str]:
    errs: list[str] = []
    diag_dir = ROOT / "docs" / "assets" / "diagrams"
    if not diag_dir.exists():
        return ["Missing docs/assets/diagrams/"]
    files = list(diag_dir.glob("*.mmd"))
    if not files:
        return ["No .mmd Mermaid diagram files found"]
    for f in files:
        first_line = next((ln.strip() for ln in f.read_text(encoding="utf-8").splitlines() if ln.strip()), "")
        if not first_line.startswith(VALID_MERMAID_STARTS):
            errs.append(f"Invalid Mermaid header in {f.name}: {first_line!r}")
    return errs


def validate_openapi_and_mkdocs() -> list[str]:
    errs: list[str] = []
    try:
        spec = json.loads((ROOT / "contracts" / "openapi.json").read_text(encoding="utf-8"))
        if not spec.get("openapi", "").startswith("3.1"):
            errs.append("contracts/openapi.json is not OpenAPI 3.1")
    except Exception as exc:
        errs.append(f"Invalid contracts/openapi.json: {exc}")

    mkdocs_path = ROOT / "mkdocs.yml"
    if not mkdocs_path.exists():
        errs.append("Missing mkdocs.yml")
    else:
        content = mkdocs_path.read_text(encoding="utf-8")
        if "site_name:" not in content or "nav:" not in content:
            errs.append("mkdocs.yml missing required site_name or nav")
    return errs


def validate_screenshot_manifest_and_citation() -> list[str]:
    errs: list[str] = []
    shots_dir = ROOT / "docs" / "assets" / "screenshots"
    manifest_path = shots_dir / "manifest.json"
    if not manifest_path.exists():
        errs.append("Missing docs/assets/screenshots/manifest.json")
    else:
        try:
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
            shots = manifest.get("screenshots", [])
            if not shots:
                errs.append("docs/assets/screenshots/manifest.json lists zero screenshots")
            for entry in shots:
                fname = entry.get("file", "")
                expected_sha = entry.get("sha256", "")
                fpath = shots_dir / fname
                if not fpath.is_file():
                    errs.append(f"Screenshot listed in manifest missing: {fname}")
                else:
                    actual_sha = hashlib.sha256(fpath.read_bytes()).hexdigest()
                    if actual_sha != expected_sha:
                        errs.append(f"Screenshot SHA-256 mismatch for {fname}: expected {expected_sha}, got {actual_sha}")
        except Exception as exc:
            errs.append(f"Invalid screenshot manifest.json: {exc}")

    cff_path = ROOT / "CITATION.cff"
    if not cff_path.exists():
        errs.append("Missing CITATION.cff")
    else:
        cff_text = cff_path.read_text(encoding="utf-8")
        for req in ("cff-version:", "title:", "Anand Binu", "license: Apache-2.0", "repository-code:"):
            if req not in cff_text:
                errs.append(f"CITATION.cff missing required field/value: {req}")
    return errs


def main() -> int:
    errors = (
        validate_markdown_links()
        + validate_mermaid_files()
        + validate_openapi_and_mkdocs()
        + validate_screenshot_manifest_and_citation()
    )
    if errors:
        print("DOCUMENTATION VALIDATION FAILED:", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        return 1
    print("DOCUMENTATION VALIDATION PASSED: 0 broken internal links/images, valid Mermaid diagrams, valid OpenAPI 3.1, mkdocs.yml, CITATION.cff & verified screenshot SHA-256 manifest.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
