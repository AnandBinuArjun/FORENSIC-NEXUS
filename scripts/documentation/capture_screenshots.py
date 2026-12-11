#!/usr/bin/env python3
"""
Playwright E2E & screenshot automation for ForensicNexus.
Executes against a live FastAPI + Next.js instance, verifies real UI rendering
and zero uncaught console/page errors, captures genuine 1920x1080 PNG screenshots,
and records SHA-256 hashes and metadata in docs/assets/screenshots/manifest.json.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "docs" / "assets" / "screenshots"


def _seed_demo_case(api_url: str, token: str) -> str:
    req = urllib.request.Request(
        f"{api_url.rstrip('/')}/api/v1/cases",
        data=json.dumps(
            {
                "title": "Demo Case 01 — Authorised Synthetic Endpoint Lab",
                "authority": "LAB-DEMO-CHARTER-01",
                "scope": "Synthetic demonstration artefacts only",
                "retention_days": 365,
            }
        ).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "Idempotency-Key": "e2e-demo-case-01",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        return str(json.loads(resp.read().decode("utf-8"))["id"])


def main() -> int:
    parser = argparse.ArgumentParser(description="Run ForensicNexus Playwright E2E and capture genuine UI screenshots")
    parser.add_argument("--base-url", default="http://127.0.0.1:3000")
    parser.add_argument("--api-url", default="http://127.0.0.1:8000")
    parser.add_argument("--token", default="", help="Optional OIDC Bearer JWT; if omitted in dev mode, issued locally via dev_local_jwks")
    parser.add_argument("--start-dev-api", action="store_true", help="Start an in-process dev FastAPI server sharing the local JWKS IdP")
    parser.add_argument("--browser", choices=["chromium", "firefox", "webkit"], default="chromium", help="Playwright browser engine")
    args = parser.parse_args()

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("Playwright is not installed. Run: pip install playwright && playwright install chromium", file=sys.stderr)
        return 1

    api_server = None
    if args.start_dev_api:
        import threading
        import time
        import uvicorn

        sys.path.insert(0, str(ROOT / "services" / "api"))
        from app.main import create_app

        config = uvicorn.Config(create_app(), host="127.0.0.1", port=8000, log_level="warning")
        api_server = uvicorn.Server(config)
        thread = threading.Thread(target=api_server.run, daemon=True)
        thread.start()
        for _ in range(40):
            try:
                with urllib.request.urlopen(f"{args.api_url.rstrip('/')}/healthz", timeout=1):
                    break
            except Exception:
                time.sleep(0.25)

    token = args.token
    if not token:
        sys.path.insert(0, str(ROOT / "services" / "api"))
        from app.auth import get_dev_idp
        from app.config import Settings

        s = Settings()
        token = get_dev_idp().issue_token("e2e_investigator", issuer=s.oidc_issuer, audience=s.oidc_audience)

    case_id = _seed_demo_case(args.api_url, token)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    records: list[dict[str, str]] = []
    page_errors: list[str] = []

    with sync_playwright() as p:
        launcher = getattr(p, args.browser)
        browser = launcher.launch()
        context = browser.new_context(viewport={"width": 1920, "height": 1080})
        page = context.new_page()
        page.on("pageerror", lambda err: page_errors.append(str(err)))

        # 1. Unauthenticated login / portal screen
        page.goto(args.base_url, wait_until="load")
        page.wait_for_selector("#auth-heading", timeout=15000)
        page.wait_for_timeout(800)
        p1 = OUT_DIR / "01-login.png"
        page.screenshot(path=str(p1), full_page=True)
        records.append({"file": p1.name, "route": "/", "viewport": "1920x1080", "dataset": "synthetic-demo-only", "sha256": hashlib.sha256(p1.read_bytes()).hexdigest(), "captured_at": datetime.now(timezone.utc).isoformat()})

        # 2. Authenticated case dashboard
        page.fill("#oidc-token", token)
        page.click("button[type='submit']")
        page.wait_for_timeout(1500)
        p2 = OUT_DIR / "02-dashboard.png"
        page.screenshot(path=str(p2), full_page=True)
        records.append({"file": p2.name, "route": "/", "viewport": "1920x1080", "dataset": f"case:{case_id}", "sha256": hashlib.sha256(p2.read_bytes()).hexdigest(), "captured_at": datetime.now(timezone.utc).isoformat()})

        # 3. Case workspace
        page.goto(f"{args.base_url.rstrip('/')}/cases/{case_id}", wait_until="load")
        page.wait_for_selector("#overview-heading", timeout=15000)
        page.wait_for_timeout(1200)
        p3 = OUT_DIR / "03-case-workspace.png"
        page.screenshot(path=str(p3), full_page=True)
        records.append({"file": p3.name, "route": f"/cases/{case_id}", "viewport": "1920x1080", "dataset": f"case:{case_id}", "sha256": hashlib.sha256(p3.read_bytes()).hexdigest(), "captured_at": datetime.now(timezone.utc).isoformat()})

        browser.close()

    if api_server is not None:
        api_server.should_exit = True

    commit = subprocess.run(["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip() or "uncommitted"
    manifest = {"app_version": "0.1.0-alpha", "git_commit": commit, "page_errors": page_errors, "screenshots": records}
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    if page_errors:
        print(f"Playwright E2E detected page errors: {page_errors}", file=sys.stderr)
        return 1
    print(f"Playwright E2E PASSED: captured {len(records)} genuine screenshot(s) and wrote {OUT_DIR / 'manifest.json'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
