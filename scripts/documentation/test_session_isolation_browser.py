#!/usr/bin/env python3
"""
P1 — Live Browser Session Isolation & Tenant Separation Regression Suite.
Executes against live FastAPI + Next.js 16.5.1 via headless Microsoft Edge CDP:
1. Seeds User A (case_a_secret) and User B (case_b_secret) as completely isolated owners.
2. User A authenticates and sees ONLY Case A.
3. User A signs out -> verifies sessionStorage cleared and Case A immediately purged from DOM.
4. Browser Back-navigation after logout -> verifies Case A does NOT reappear.
5. User B authenticates -> verifies User B sees ONLY Case B (never Case A).
6. User B navigates directly to /cases/<case_a_id> -> verifies 404 non-member masking (Case A title never exposed).
7. Expired / invalid JWT token -> verifies automatic HTTP 401 sign-out clears sessionStorage.
8. Live HTTP security header verification on Next.js responses (X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy).
"""

from __future__ import annotations

import asyncio
import json
import os
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
from pathlib import Path

import httpx
import uvicorn

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts" / "documentation"))
sys.path.insert(0, str(ROOT / "services" / "api"))
sys.path.insert(0, str(ROOT / "services" / "worker"))

from capture_edge_cdp_screenshots import MinimalCDP  # noqa: E402
from app.auth import get_dev_idp  # noqa: E402
from app.config import get_settings  # noqa: E402
from app.main import create_app  # noqa: E402


async def seed_two_isolated_users(settings) -> tuple[str, str, str, str]:
    idp = get_dev_idp()
    tok_a = idp.issue_token("investigator_alpha", issuer=settings.oidc_issuer, audience=settings.oidc_audience)
    tok_b = idp.issue_token("investigator_beta", issuer=settings.oidc_issuer, audience=settings.oidc_audience)

    async with httpx.AsyncClient(base_url="http://127.0.0.1:8000", timeout=15.0) as client:
        ra = await client.post(
            "/api/v1/cases",
            json={
                "title": "ALPHA-SECRET-CASE-9001",
                "authority": "ALPHA-CHARTER-01",
                "scope": "Alpha isolated scope",
                "retention_days": 365,
            },
            headers={"Authorization": f"Bearer {tok_a}", "Idempotency-Key": "sess-iso-alpha"},
        )
        assert ra.status_code in (200, 201), ra.text
        case_a = ra.json()["id"]

        rb = await client.post(
            "/api/v1/cases",
            json={
                "title": "BETA-SECRET-CASE-9002",
                "authority": "BETA-CHARTER-02",
                "scope": "Beta isolated scope",
                "retention_days": 365,
            },
            headers={"Authorization": f"Bearer {tok_b}", "Idempotency-Key": "sess-iso-beta"},
        )
        assert rb.status_code in (200, 201), rb.text
        case_b = rb.json()["id"]

    return tok_a, case_a, tok_b, case_b


def main() -> int:
    edge_exe = Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")
    if not edge_exe.exists():
        print("Microsoft Edge not found; browser session isolation test blocked on this host.", file=sys.stderr)
        return 1

    with tempfile.TemporaryDirectory(prefix="fn_sess_iso_", ignore_cleanup_errors=True) as td:
        tmp = Path(td)
        os.environ["FN_ENVIRONMENT"] = "development"
        os.environ["FN_DATABASE_URL"] = f"sqlite:///{(tmp / 'sess_iso.db').as_posix()}"
        os.environ["FN_AUTH_MODE"] = "dev_local_jwks"
        os.environ["FN_LOCAL_VAULT_DIR"] = str(tmp / "vault")
        os.environ["FN_CHECKPOINT_DIR"] = str(tmp / "checkpoints")
        os.environ["FN_KMS_KEY_ID"] = "sess-iso-ed25519-v1"
        get_settings.cache_clear()
        settings = get_settings()
        app = create_app(settings)

        api_server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=8000, log_level="warning"))
        threading.Thread(target=api_server.run, daemon=True).start()
        for _ in range(40):
            try:
                urllib.request.urlopen("http://127.0.0.1:8000/healthz", timeout=1)
                break
            except Exception:
                time.sleep(0.25)

        tok_a, case_a, tok_b, case_b = asyncio.run(seed_two_isolated_users(settings))

        web_proc = subprocess.Popen(
            ["cmd.exe", "/c", "cd apps\\web && npx.cmd next start -H 127.0.0.1 -p 3000"],
            cwd=str(ROOT),
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        for _ in range(40):
            try:
                urllib.request.urlopen("http://127.0.0.1:3000", timeout=1)
                break
            except Exception:
                time.sleep(0.3)

        # Verify live Next.js defensive HTTP security headers
        with urllib.request.urlopen("http://127.0.0.1:3000/", timeout=5) as resp:
            hdrs = {k.lower(): v for k, v in resp.headers.items()}
        headers_ok = (
            hdrs.get("x-content-type-options") == "nosniff"
            and hdrs.get("x-frame-options") == "DENY"
            and hdrs.get("referrer-policy") == "no-referrer"
            and "camera=()" in hdrs.get("permissions-policy", "")
        )

        edge_proc = subprocess.Popen(
            [
                str(edge_exe),
                "--headless=new",
                "--disable-gpu",
                "--no-first-run",
                "--remote-debugging-port=9226",
                f"--user-data-dir={tmp / 'edge_sess'}",
                "--window-size=1920,1080",
                "about:blank",
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        ws_url = ""
        for _ in range(40):
            try:
                pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9226/json", timeout=1).read().decode("utf-8"))
                targets = [p for p in pages if p.get("type") == "page" and p.get("webSocketDebuggerUrl")]
                if targets:
                    ws_url = targets[0]["webSocketDebuggerUrl"]
                    break
            except Exception:
                time.sleep(0.25)
        assert ws_url, "Failed to connect to Edge CDP on port 9226"

        cdp = MinimalCDP(ws_url)
        results: dict[str, object] = {"nextjs_security_headers_verified": headers_ok}
        try:
            cdp.call("Page.enable")
            cdp.call("Runtime.enable")
            cdp.call(
                "Page.addScriptToEvaluateOnNewDocument",
                {
                    "source": (
                        "window.__fnErrors = []; "
                        "window.addEventListener('error', e => window.__fnErrors.push(e.message || String(e.error))); "
                        "window.addEventListener('unhandledrejection', e => window.__fnErrors.push(String(e.reason)));"
                    )
                },
            )

            # 1. User A signs in -> sees ONLY Case A
            cdp.call("Page.navigate", {"url": "http://127.0.0.1:3000/"})
            time.sleep(1.5)
            cdp.eval_js(f"window.sessionStorage.setItem('fn_bearer_token', {json.dumps(tok_a)});")
            cdp.call("Page.reload", {"ignoreCache": True})
            time.sleep(2.0)
            body_a = str(cdp.eval_js("document.body.innerText") or "")
            results["user_a_sees_only_case_a"] = ("ALPHA-SECRET-CASE-9001" in body_a) and ("BETA-SECRET-CASE-9002" not in body_a)

            # 2. User A visits Case A, then Signs Out
            cdp.call("Page.navigate", {"url": f"http://127.0.0.1:3000/cases/{case_a}"})
            time.sleep(2.0)
            cdp.eval_js("Array.from(document.querySelectorAll('button')).find(x => x.textContent.trim() === 'Sign Out')?.click()")
            time.sleep(1.0)
            tok_after_signout = cdp.eval_js("window.sessionStorage.getItem('fn_bearer_token')")
            body_after_signout = str(cdp.eval_js("document.body.innerText") or "")
            results["signout_purges_token_and_case_a"] = (tok_after_signout is None) and ("ALPHA-SECRET-CASE-9001" not in body_after_signout)

            # 3. Browser Back navigation after logout must NOT expose Case A
            cdp.eval_js("window.history.back()")
            time.sleep(1.5)
            body_after_back = str(cdp.eval_js("document.body.innerText") or "")
            results["back_nav_after_logout_blocks_case_a"] = "ALPHA-SECRET-CASE-9001" not in body_after_back

            # 4. User B signs in -> sees ONLY Case B (zero cross-session leakage)
            cdp.call("Page.navigate", {"url": "http://127.0.0.1:3000/"})
            time.sleep(1.5)
            cdp.eval_js(f"window.sessionStorage.setItem('fn_bearer_token', {json.dumps(tok_b)});")
            cdp.call("Page.reload", {"ignoreCache": True})
            time.sleep(2.0)
            body_b = str(cdp.eval_js("document.body.innerText") or "")
            results["user_b_sees_only_case_b"] = ("BETA-SECRET-CASE-9002" in body_b) and ("ALPHA-SECRET-CASE-9001" not in body_b)

            # 5. User B attempts unauthorised direct URL access to Case A -> 404 masking, never exposes Case A
            cdp.call("Page.navigate", {"url": f"http://127.0.0.1:3000/cases/{case_a}"})
            time.sleep(2.0)
            body_unauth = str(cdp.eval_js("document.body.innerText") or "")
            results["unauthorised_case_url_masked_404"] = ("ALPHA-SECRET-CASE-9001" not in body_unauth) and ("404" in body_unauth or "Not Found" in body_unauth)

            # 6. Invalid / expired JWT -> HTTP 401 triggers automatic signOut()
            cdp.eval_js("window.sessionStorage.setItem('fn_bearer_token', 'invalid.expired.jwt');")
            cdp.call("Page.navigate", {"url": "http://127.0.0.1:3000/"})
            time.sleep(2.0)
            tok_after_401 = cdp.eval_js("window.sessionStorage.getItem('fn_bearer_token')")
            results["http_401_auto_clears_expired_session"] = tok_after_401 is None

            results["uncaught_js_errors"] = cdp.eval_js("window.__fnErrors || []")
        finally:
            cdp.close()
            edge_proc.terminate()
            web_proc.terminate()
            api_server.should_exit = True

    print(json.dumps(results, indent=2))
    passed = (
        results["nextjs_security_headers_verified"] is True
        and results["user_a_sees_only_case_a"] is True
        and results["signout_purges_token_and_case_a"] is True
        and results["back_nav_after_logout_blocks_case_a"] is True
        and results["user_b_sees_only_case_b"] is True
        and results["unauthorised_case_url_masked_404"] is True
        and results["http_401_auto_clears_expired_session"] is True
        and len(results["uncaught_js_errors"]) == 0  # type: ignore[arg-type]
    )
    print(f"SESSION ISOLATION BROWSER REGRESSION: {'PASSED' if passed else 'FAILED'}")
    return 0 if passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
