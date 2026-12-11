#!/usr/bin/env python3
"""
ForensicNexus Website Verification & Genuine Screenshot Capture Utility.

Starts the built Next.js website (`apps/website`) on 127.0.0.1:3100, verifies HTTP 200
and security headers across key routes, captures genuine screenshots with headless
Microsoft Edge, writes SHA-256 manifest, and terminates the server cleanly.
"""

from __future__ import annotations

import hashlib
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
WEBSITE_DIR = REPO_ROOT / "apps" / "website"
OUT_DIR = REPO_ROOT / "docs" / "assets" / "website-screenshots"
BASE_URL = "http://127.0.0.1:3100"

EDGE_CANDIDATES = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]

REQUIRED_HEADERS = [
    "content-security-policy",
    "strict-transport-security",
    "x-frame-options",
    "x-content-type-options",
    "referrer-policy",
]

CAPTURES = [
    ("01-homepage-desktop.png", "/", "1440,900"),
    ("02-homepage-mobile.png", "/", "390,844"),
    ("03-product-showcase.png", "/screenshots", "1440,900"),
    ("04-evidence-management.png", "/features/evidence-management", "1440,900"),
    ("05-investigation-intelligence.png", "/features/investigation-intelligence", "1440,900"),
    ("06-ai-assistant-section.png", "/security", "1440,900"),
    ("07-download-centre.png", "/download", "1440,900"),
    ("08-feature-page.png", "/features/reporting", "1440,900"),
    ("09-trust-centre.png", "/trust", "1440,900"),
    ("10-documentation.png", "/docs", "1440,900"),
    ("11-knowledge-base.png", "/knowledge-base", "1440,900"),
    ("12-about-page.png", "/about", "1440,900"),
    ("13-mobile-navigation.png", "/download", "390,844"),
    ("14-footer.png", "/faq", "1440,900"),
    ("15-compare-centre.png", "/compare", "1440,900"),
    ("16-compare-matrix.png", "/compare/matrix", "1440,900"),
    ("17-compare-vs-autopsy.png", "/compare/forensicnexus-vs-autopsy", "1440,900"),
]


def find_edge() -> str:
    for c in EDGE_CANDIDATES:
        if Path(c).is_file():
            return c
    found = shutil.which("msedge") or shutil.which("chromium") or shutil.which("google-chrome")
    if not found:
        raise RuntimeError("No headless Chromium/Edge binary found")
    return found


def wait_for_server(timeout_s: int = 30) -> None:
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(BASE_URL + "/", timeout=2) as resp:
                if resp.status == 200:
                    return
        except Exception:
            time.sleep(0.5)
    raise RuntimeError("Timed out waiting for apps/website server on 127.0.0.1:3100")


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> int:
    edge_bin = find_edge()
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    npm_cmd = "npm.cmd" if os.name == "nt" else "npm"

    proc = subprocess.Popen(
        [npm_cmd, "run", "start"],
        cwd=str(WEBSITE_DIR),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        wait_for_server()

        # 1. Verify HTTP 200 & security headers on key routes
        header_report: dict[str, dict[str, str]] = {}
        for route in ["/", "/download", "/docs", "/trust", "/robots.txt", "/sitemap.xml", "/llms.txt"]:
            with urllib.request.urlopen(BASE_URL + route, timeout=5) as resp:
                if resp.status != 200:
                    raise RuntimeError(f"Route {route} returned HTTP {resp.status}")
                hdrs = {k.lower(): v for k, v in resp.headers.items()}
                if route in {"/", "/download", "/docs", "/trust"}:
                    missing = [h for h in REQUIRED_HEADERS if h not in hdrs]
                    if missing:
                        raise RuntimeError(f"Route {route} missing security headers: {missing}")
                header_report[route] = {h: hdrs.get(h, "") for h in REQUIRED_HEADERS}

        # 2. Capture genuine screenshots with headless Edge
        entries = []
        for filename, route, viewport in CAPTURES:
            out_path = OUT_DIR / filename
            subprocess.run(
                [
                    edge_bin,
                    "--headless=new",
                    "--disable-gpu",
                    "--hide-scrollbars",
                    "--force-device-scale-factor=1",
                    f"--window-size={viewport}",
                    f"--screenshot={out_path}",
                    BASE_URL + route,
                ],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=30,
            )
            if not out_path.is_file() or out_path.stat().st_size == 0:
                raise RuntimeError(f"Failed to capture non-empty screenshot: {out_path}")
            entries.append(
                {
                    "file": filename,
                    "route": route,
                    "viewport": viewport.replace(",", "x"),
                    "size_bytes": out_path.stat().st_size,
                    "sha256": sha256_file(out_path),
                }
            )

        commit = (
            subprocess.check_output(["git", "rev-parse", "--short", "HEAD"], cwd=str(REPO_ROOT), text=True).strip()
        )
        manifest = {
            "schema_version": "1.0.0",
            "captured_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "base_commit": commit,
            "browser": "Microsoft Edge Headless",
            "verified_routes_headers": list(header_report.keys()),
            "screenshots": entries,
        }
        (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        print(json.dumps({"verified": True, "captured_count": len(entries), "routes_checked": len(header_report)}, indent=2))
        return 0
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()


if __name__ == "__main__":
    raise SystemExit(main())
