#!/usr/bin/env python3
"""
Playwright screenshot automation for ForensicNexus documentation.
Captures genuine 1920x1080 screenshots from an authorised local demonstration instance
and records SHA-256 hashes and metadata in docs/assets/screenshots/manifest.json.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "docs" / "assets" / "screenshots"


def main() -> int:
    parser = argparse.ArgumentParser(description="Capture genuine ForensicNexus UI screenshots via Playwright")
    parser.add_argument("--base-url", default="http://127.0.0.1:3000")
    parser.add_argument("--api-url", default="http://127.0.0.1:8000")
    args = parser.parse_args()

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("Playwright is not installed. Run: pip install playwright && playwright install chromium", file=sys.stderr)
        return 1

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    records = []

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1920, "height": 1080})
        page.goto(args.base_url, wait_until="networkidle")
        out_path = OUT_DIR / "01_cases_auth.png"
        page.screenshot(path=str(out_path), full_page=True)
        digest = hashlib.sha256(out_path.read_bytes()).hexdigest()
        records.append(
            {
                "file": out_path.name,
                "route": "/",
                "viewport": "1920x1080",
                "dataset": "synthetic-demo-only",
                "sha256": digest,
                "captured_at": datetime.now(timezone.utc).isoformat(),
            }
        )
        browser.close()

    commit = subprocess.run(["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip() or "uncommitted"
    manifest = {"app_version": "1.0.0", "git_commit": commit, "screenshots": records}
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Captured {len(records)} screenshot(s) and wrote {OUT_DIR / 'manifest.json'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
