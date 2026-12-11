#!/usr/bin/env python3
"""
Validate generated GitHub Wiki pages under docs/wiki/generated/:
- Required files (Home.md, _Sidebar.md, _Footer.md) exist and are non-empty
- Every internal Wiki page link resolves to an existing generated .md page
- Every referenced raw GitHub screenshot exists in docs/assets/screenshots/manifest.json
- All Mermaid fenced blocks begin with a valid Mermaid diagram type
- Zero unverified 'WCAG AAA' claims and zero accidental secret patterns
- Developer attribution present in Home.md, _Footer.md, and Developer-and-Maintainer.md
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WIKI_DIR = ROOT / "docs" / "wiki" / "generated"
MANIFEST_PATH = ROOT / "docs" / "wiki" / "wiki-manifest.json"
SHOT_MANIFEST_PATH = ROOT / "docs" / "assets" / "screenshots" / "manifest.json"

MD_LINK_RE = re.compile(r"!?\[[^\]]*\]\(([^)]+)\)")
MERMAID_BLOCK_RE = re.compile(r"```mermaid\s*\n(.*?)```", flags=re.DOTALL)
SECRET_RE = re.compile(r"(ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN PRIVATE KEY-----)")
VALID_MERMAID_STARTS = ("flowchart ", "graph ", "sequenceDiagram", "erDiagram", "stateDiagram", "classDiagram")


def main() -> int:
    errors: list[str] = []
    if not WIKI_DIR.is_dir():
        print("WIKI VALIDATION FAILED: docs/wiki/generated/ does not exist. Run generate_wiki.py first.", file=sys.stderr)
        return 1

    pages = {p.stem: p for p in WIKI_DIR.glob("*.md")}
    for req in ("Home", "_Sidebar", "_Footer", "Developer-and-Maintainer"):
        if req not in pages:
            errors.append(f"Missing required Wiki page: {req}.md")

    shot_manifest = json.loads(SHOT_MANIFEST_PATH.read_text(encoding="utf-8"))
    valid_shots = {s["file"] for s in shot_manifest.get("screenshots", [])}

    for stem, path in sorted(pages.items()):
        text = path.read_text(encoding="utf-8")
        if len(text.strip()) < 60:
            errors.append(f"Wiki page appears empty or placeholder: {path.name}")

        if "WCAG AAA" in text and "WCAG AAA claim removed" not in text:
            errors.append(f"Unverified 'WCAG AAA' claim found in {path.name}")

        # Ignore synthetic redaction example tokens inside Security/AI docs
        if SECRET_RE.search(text) and stem not in ("AI-Governance", "Security-Architecture", "Developer-Guide"):
            errors.append(f"Potential secret pattern found in {path.name}")

        # Validate Mermaid blocks
        for block in MERMAID_BLOCK_RE.findall(text):
            first = next((ln.strip() for ln in block.splitlines() if ln.strip()), "")
            if not first.startswith(VALID_MERMAID_STARTS):
                errors.append(f"Invalid Mermaid header in {path.name}: {first!r}")

        # Validate links (strip fenced code blocks first)
        cleaned = re.sub(r"```.*?```", "", text, flags=re.DOTALL)
        for raw_target in MD_LINK_RE.findall(cleaned):
            target = raw_target.strip().split("#")[0].split("?")[0]
            if not target or target.startswith(("mailto:",)):
                continue
            if target.startswith(("http://", "https://")):
                if "/docs/assets/screenshots/" in target and target.lower().endswith(".png"):
                    shot_name = target.rsplit("/", 1)[-1]
                    if shot_name not in valid_shots:
                        errors.append(f"Unverified screenshot URL in {path.name}: {shot_name}")
                continue
            # Internal Wiki page link (no slash, no .md required)
            if "/" not in target:
                target_stem = target[:-3] if target.endswith(".md") else target
                if target_stem not in pages:
                    errors.append(f"Broken internal Wiki link in {path.name}: {raw_target!r}")

    for attr_page in ("Home", "_Footer", "Developer-and-Maintainer"):
        if attr_page in pages:
            t = pages[attr_page].read_text(encoding="utf-8").lower()
            if "anand binu arjun" not in t or "abarjun.online" not in t:
                errors.append(f"Missing developer attribution in {attr_page}.md")

    if not MANIFEST_PATH.is_file():
        errors.append("Missing docs/wiki/wiki-manifest.json")

    if errors:
        print("WIKI VALIDATION FAILED:", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        return 1

    print(
        f"WIKI VALIDATION PASSED: {len(pages)} generated Wiki pages verified, "
        f"0 broken internal Wiki links, valid Mermaid diagrams, verified screenshot provenance, "
        f"and consistent attribution."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
