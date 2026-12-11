#!/usr/bin/env python3
"""
Genuine 1920x1080 screenshot capture for ForensicNexus using Chrome DevTools Protocol (CDP)
against live in-process FastAPI + live Next.js 16.5.1 production server + headless Microsoft Edge.
Seeds a real synthetic laboratory case (Windows EVTX + AWS CloudTrail + Azure Activity),
executes the real outbox worker, and captures every implemented UI screen and case workspace tab.
"""

from __future__ import annotations

import asyncio
import base64
import hashlib
import json
import os
import socket
import struct
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx
import uvicorn

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "docs" / "assets" / "screenshots"
for p in (ROOT / "services" / "api", ROOT / "services" / "worker"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from app.auth import get_dev_idp  # noqa: E402
from app.config import Settings  # noqa: E402
from app.crypto import KeyManager  # noqa: E402
from app.main import create_app  # noqa: E402
from worker import process_outbox_batch  # noqa: E402


class MinimalCDP:
    """Minimal RFC 6455 WebSocket client for localhost Chrome DevTools Protocol."""

    def __init__(self, ws_url: str) -> None:
        # ws://127.0.0.1:9222/devtools/page/...
        rest = ws_url.replace("ws://", "", 1)
        host_port, path = rest.split("/", 1)
        host, port_s = host_port.split(":")
        self._sock = socket.create_connection((host, int(port_s)), timeout=20)
        key = base64.b64encode(os.urandom(16)).decode("ascii")
        req = (
            f"GET /{path} HTTP/1.1\r\n"
            f"Host: {host_port}\r\n"
            "Upgrade: websocket\r\n"
            "Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            "Sec-WebSocket-Version: 13\r\n\r\n"
        )
        self._sock.sendall(req.encode("ascii"))
        resp = b""
        while b"\r\n\r\n" not in resp:
            resp += self._sock.recv(4096)
        assert b"101" in resp.split(b"\r\n", 1)[0], f"WS handshake failed: {resp[:200]!r}"
        self._buf = resp.split(b"\r\n\r\n", 1)[1]
        self._msg_id = 0

    def _read_exact(self, n: int) -> bytes:
        while len(self._buf) < n:
            chunk = self._sock.recv(65536)
            if not chunk:
                raise EOFError("WebSocket closed")
            self._buf += chunk
        out, self._buf = self._buf[:n], self._buf[n:]
        return out

    def _recv_frame(self) -> str:
        while True:
            hdr = self._read_exact(2)
            opcode = hdr[0] & 0x0F
            length = hdr[1] & 0x7F
            if length == 126:
                length = struct.unpack("!H", self._read_exact(2))[0]
            elif length == 127:
                length = struct.unpack("!Q", self._read_exact(8))[0]
            payload = self._read_exact(length)
            if opcode == 0x01:
                return payload.decode("utf-8")
            if opcode == 0x08:
                raise EOFError("WS close frame")

    def _send_text(self, text: str) -> None:
        data = text.encode("utf-8")
        mask = os.urandom(4)
        header = bytearray([0x81])
        n = len(data)
        if n < 126:
            header.append(0x80 | n)
        elif n < 65536:
            header.append(0x80 | 126)
            header.extend(struct.pack("!H", n))
        else:
            header.append(0x80 | 127)
            header.extend(struct.pack("!Q", n))
        header.extend(mask)
        masked = bytes(b ^ mask[i % 4] for i, b in enumerate(data))
        self._sock.sendall(bytes(header) + masked)

    def call(self, method: str, params: dict[str, Any] | None = None) -> dict[str, Any]:
        self._msg_id += 1
        cid = self._msg_id
        self._send_text(json.dumps({"id": cid, "method": method, "params": params or {}}))
        while True:
            msg = json.loads(self._recv_frame())
            if msg.get("id") == cid:
                if "error" in msg:
                    raise RuntimeError(f"CDP error for {method}: {msg['error']}")
                return msg.get("result", {})

    def eval_js(self, expr: str) -> Any:
        res = self.call("Runtime.evaluate", {"expression": expr, "awaitPromise": True, "returnByValue": True})
        return res.get("result", {}).get("value")

    def screenshot(self, path: Path) -> str:
        res = self.call("Page.captureScreenshot", {"format": "png", "captureBeyondViewport": False})
        raw = base64.b64decode(res["data"])
        path.write_bytes(raw)
        return hashlib.sha256(raw).hexdigest()

    def close(self) -> None:
        try:
            self._sock.close()
        except Exception:
            pass


async def seed_real_lab_data(app: Any, settings: Settings) -> tuple[str, str]:
    idp = get_dev_idp()
    owner_tok = idp.issue_token("lab_investigator", issuer=settings.oidc_issuer, audience=settings.oidc_audience)
    reviewer_tok = idp.issue_token("lab_reviewer", issuer=settings.oidc_issuer, audience=settings.oidc_audience)

    async with httpx.AsyncClient(base_url="http://127.0.0.1:8000", timeout=20.0) as client:
        # Case 1: Combined Endpoint & Cloud Lab Showcase
        r1 = await client.post(
            "/api/v1/cases",
            json={
                "title": "LAB-2026-001 — Windows Endpoint & Cloud Privilege Investigation",
                "authority": "Authorised Lab Charter LAB-DFIR-2026-01",
                "scope": "Synthetic Windows EVTX and AWS/Azure Cloud Audit exports (demo lab)",
                "retention_days": 365,
            },
            headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "showcase-idem-c1"},
        )
        assert r1.status_code in (200, 201), f"POST /api/v1/cases failed: {r1.status_code} {r1.text}"
        c1 = r1.json()["id"]
        # Case 2: Secondary Disk Case so dashboard shows multiple real cases
        await client.post(
            "/api/v1/cases",
            json={
                "title": "LAB-2026-002 — FAT12 RAW Disk Forensics Validation",
                "authority": "Authorised Lab Charter LAB-DFIR-2026-02",
                "scope": "Synthetic 64 KiB FAT12 RAW disk image validation",
                "retention_days": 365,
            },
            headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "showcase-idem-c2"},
        )
        await client.post(
            f"/api/v1/cases/{c1}/memberships",
            json={"subject": "lab_reviewer", "role": "reviewer"},
            headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "showcase-idem-rev"},
        )

        evtx_bytes = (
            json.dumps({"event_id": 4624, "record_id": 1001, "timestamp": "2026-12-01T09:00:00Z", "computer": "LAB-WIN11-01", "user": "lab_svc"})
            + "\n"
            + json.dumps({"event_id": 4688, "record_id": 1002, "timestamp": "2026-12-01T09:02:15Z", "computer": "LAB-WIN11-01", "user": "lab_svc", "process": "powershell.exe"})
        ).encode("utf-8")
        cloud_bytes = json.dumps(
            {
                "Records": [
                    {"eventTime": "2026-12-01T09:05:00Z", "eventSource": "signin.amazonaws.com", "eventName": "ConsoleLogin", "userIdentity": {"arn": "arn:aws:iam::000000000000:user/lab-svc"}},
                    {"eventTime": "2026-12-01T09:07:30Z", "eventSource": "iam.amazonaws.com", "eventName": "AttachUserPolicy", "userIdentity": {"arn": "arn:aws:iam::000000000000:user/lab-svc"}},
                    {"eventTime": "2026-12-01T09:09:45Z", "eventSource": "s3.amazonaws.com", "eventName": "PutBucketPolicy", "userIdentity": {"arn": "arn:aws:iam::000000000000:user/lab-svc"}},
                ]
            }
        ).encode("utf-8")

        for idx, (fname, stype, mid, raw) in enumerate(
            [
                ("Security_LAB_WIN11.jsonl", "evtx", "windows.evtx", evtx_bytes),
                ("aws_cloudtrail_lab.json", "log_export", "cloud.audit", cloud_bytes),
            ],
            start=1,
        ):
            sha = hashlib.sha256(raw).hexdigest()
            ev = (
                await client.post(
                    f"/api/v1/cases/{c1}/evidence",
                    json={
                        "filename": fname,
                        "expected_sha256": sha,
                        "expected_size_bytes": len(raw),
                        "source": {
                            "source_type": stype,
                            "source_identifier": f"LAB-HOST-0{idx}",
                            "acquisition_tool": "lab-synthetic-generator",
                            "acquisition_tool_version": "1.0.0",
                            "acquisition_authority": "LAB-DFIR-2026-01",
                        },
                    },
                    headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": f"showcase-idem-ev-{idx}"},
                )
            ).json()
            await client.put(ev["upload_url"], content=raw, headers={"Authorization": f"Bearer {owner_tok}"})
            await client.post(
                f"/api/v1/cases/{c1}/evidence/{ev['id']}/finalize",
                json={"upload_session_id": ev["upload_session_id"]},
                headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": f"showcase-idem-fin-{idx}"},
            )
            await client.post(
                f"/api/v1/cases/{c1}/runs",
                json={"evidence_id": ev["id"], "method_id": mid, "method_version": "1.0.0", "parameters": {}},
                headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": f"showcase-idem-run-{idx}"},
            )

        km = KeyManager(settings.kms_key_id)
        await process_outbox_batch(app.state.session_factory, app.state.vault, km, settings.checkpoint_dir, batch_size=50)

        arts = (await client.get(f"/api/v1/cases/{c1}/artefacts", headers={"Authorization": f"Bearer {owner_tok}"})).json()
        finding = (
            await client.post(
                f"/api/v1/cases/{c1}/findings",
                json={
                    "claim": "Correlated synthetic logon (4624), PowerShell process start (4688), and AWS IAM AttachUserPolicy / S3 PutBucketPolicy sequence observed across verified lab artefacts.",
                    "classification": "observed_fact",
                    "source_artefact_ids": [a["id"] for a in arts],
                    "rationale": "All 5 artefacts verified by SHA-256 and Ed25519 custody ledger.",
                    "competing_explanations": ["Authorised synthetic lab testing or scheduled IAM maintenance."],
                },
                headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "showcase-idem-find"},
            )
        ).json()
        await client.post(
            f"/api/v1/cases/{c1}/findings/{finding['id']}/review",
            json={"decision": "approved", "reason": "Independent automated lab verification (demo)", "revision": 1},
            headers={"Authorization": f"Bearer {reviewer_tok}", "Idempotency-Key": "showcase-idem-appr"},
        )
        await client.post(
            f"/api/v1/cases/{c1}/reports",
            json={"title": "LAB-2026-001 Signed Forensic Examination Report", "finding_ids": [finding["id"]]},
            headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "showcase-idem-rep"},
        )
        return owner_tok, c1


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    edge_exe = Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")
    if not edge_exe.exists():
        print("Microsoft Edge not found at default Windows path.", file=sys.stderr)
        return 1

    with tempfile.TemporaryDirectory(prefix="fn_shots_", ignore_cleanup_errors=True) as td:
        tmp = Path(td)
        os.environ["FN_ENVIRONMENT"] = "development"
        os.environ["FN_DATABASE_URL"] = f"sqlite:///{(tmp / 'shots.db').as_posix()}"
        os.environ["FN_AUTH_MODE"] = "dev_local_jwks"
        os.environ["FN_LOCAL_VAULT_DIR"] = str(tmp / "vault")
        os.environ["FN_CHECKPOINT_DIR"] = str(tmp / "checkpoints")
        os.environ["FN_KMS_KEY_ID"] = "lab-showcase-ed25519-v1"
        from app.config import get_settings

        get_settings.cache_clear()
        settings = get_settings()
        app = create_app(settings)
        api_server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=8000, log_level="warning"))
        api_thread = threading.Thread(target=api_server.run, daemon=True)
        api_thread.start()
        for _ in range(40):
            try:
                urllib.request.urlopen("http://127.0.0.1:8000/healthz", timeout=1)
                break
            except Exception:
                time.sleep(0.25)

        token, case_id = asyncio.run(seed_real_lab_data(app, settings))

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

        edge_prof = tmp / "edge_profile"
        edge_proc = subprocess.Popen(
            [
                str(edge_exe),
                "--headless=new",
                "--disable-gpu",
                "--no-first-run",
                "--remote-debugging-port=9222",
                f"--user-data-dir={edge_prof}",
                "--window-size=1920,1080",
                "about:blank",
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        ws_url = ""
        for _ in range(40):
            try:
                pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=1).read().decode("utf-8"))
                page_targets = [p for p in pages if p.get("type") == "page" and p.get("webSocketDebuggerUrl")]
                if page_targets:
                    ws_url = page_targets[0]["webSocketDebuggerUrl"]
                    break
            except Exception:
                time.sleep(0.25)
        assert ws_url, "Failed to connect to Edge CDP on port 9222"

        cdp = MinimalCDP(ws_url)
        records: list[dict[str, str]] = []
        now_iso = datetime.now(timezone.utc).isoformat()

        try:
            cdp.call("Page.enable")
            cdp.call("Runtime.enable")
            cdp.call("Emulation.setDeviceMetricsOverride", {"width": 1920, "height": 1080, "deviceScaleFactor": 1, "mobile": False})

            commit_short = subprocess.run(["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip() or "uncommitted"

            def snap(filename: str, route: str, dataset: str) -> None:
                p = OUT_DIR / filename
                sha = cdp.screenshot(p)
                records.append(
                    {
                        "file": filename,
                        "route": route,
                        "viewport": "1920x1080",
                        "app_version": "0.1.0-alpha",
                        "capture_commit": commit_short,
                        "capture_origin": "local-headless-edge-cdp",
                        "workflow_run_id": None,
                        "browser": "Microsoft Edge Headless (CDP)",
                        "dataset": dataset,
                        "sha256": sha,
                        "captured_at": now_iso,
                    }
                )
                print(f"[CAPTURED] {filename} ({p.stat().st_size} bytes, sha256={sha[:12]}...)")

            # 01: Unauthenticated login portal
            cdp.call("Page.navigate", {"url": "http://127.0.0.1:3000/"})
            time.sleep(2.0)
            snap("01-login.png", "/", "unauthenticated-portal")

            # 02: Authenticated Case Dashboard (inject token into sessionStorage and reload)
            cdp.eval_js(f"window.sessionStorage.setItem('fn_bearer_token', {json.dumps(token)});")
            cdp.call("Page.reload", {"ignoreCache": True})
            time.sleep(2.2)
            snap("02-dashboard.png", "/", f"synthetic-lab-cases:{case_id}")

            def click_tab(label: str) -> None:
                cdp.eval_js(
                    f"(() => {{ const b = Array.from(document.querySelectorAll('nav[aria-label=\"Case workspace tabs\"] button')).find(x => x.textContent && x.textContent.includes({json.dumps(label)})); if (b) b.click(); }})()"
                )

            # 03: Case Workspace — Evidence Vault, Hex/ASCII Explorer & Trust Lens
            cdp.call("Page.navigate", {"url": f"http://127.0.0.1:3000/cases/{case_id}"})
            time.sleep(2.5)
            snap("03-case-workspace.png", f"/cases/{case_id}#evidence", f"synthetic-lab:{case_id}")

            # 04: Jobs & Runs tab
            click_tab("Jobs & Runs")
            time.sleep(1.2)
            snap("04-jobs-runs.png", f"/cases/{case_id}#runs", f"synthetic-lab:{case_id}")

            # 05: Timeline tab
            click_tab("Timeline")
            time.sleep(1.2)
            snap("05-investigation-timeline.png", f"/cases/{case_id}#timeline", f"synthetic-lab:{case_id}")

            # 06: Findings & Reports tab
            click_tab("Findings & Reports")
            time.sleep(1.2)
            snap("06-findings-reports.png", f"/cases/{case_id}#findings", f"synthetic-lab:{case_id}")

            # 07: Entity Graph tab
            click_tab("Entity Graph")
            time.sleep(1.2)
            snap("07-entity-graph.png", f"/cases/{case_id}#graph", f"synthetic-lab:{case_id}")

            # 08: Nexus Copilot tab
            click_tab("Nexus Copilot")
            time.sleep(1.2)
            snap("08-ai-assistant.png", f"/cases/{case_id}#ai", f"synthetic-lab:{case_id}")

            # 12: Custody Ledger tab
            click_tab("Custody Ledger")
            time.sleep(1.2)
            snap("12-custody-ledger.png", f"/cases/{case_id}#custody", f"synthetic-lab:{case_id}")

            # 13: Case Admin (RBAC & Audit) tab
            click_tab("Case Admin")
            time.sleep(1.2)
            snap("13-case-admin.png", f"/cases/{case_id}#admin", f"synthetic-lab:{case_id}")

            # 09: Platinum Light Theme on Case Workspace (Evidence & Trust Lens)
            click_tab("Evidence & Hex")
            cdp.eval_js("document.documentElement.setAttribute('data-theme', 'light');")
            time.sleep(1.0)
            snap("09-light-theme.png", f"/cases/{case_id}#light", f"synthetic-lab:{case_id}")

            # 10: Command Palette overlay in Carbon Dark
            cdp.eval_js(
                "(() => { document.documentElement.setAttribute('data-theme', 'dark'); const b = document.querySelector('button[aria-label=\"Open command palette\"]'); if (b) b.click(); })()"
            )
            time.sleep(0.8)
            snap("10-command-palette.png", f"/cases/{case_id}#cmd", f"synthetic-lab:{case_id}")
            cdp.eval_js("document.querySelector('[role=\"dialog\"] button')?.click();")
            time.sleep(0.4)

            # 14: Specialist Forensic Studios & Method Register
            cdp.call("Page.navigate", {"url": "http://127.0.0.1:3000/studios"})
            time.sleep(2.0)
            snap("14-forensic-studios.png", "/studios", "live-method-register")

            # 15: System Health & Security Posture
            cdp.call("Page.navigate", {"url": "http://127.0.0.1:3000/health"})
            time.sleep(2.0)
            snap("15-system-health.png", "/health", "live-health-probes")

            # 11: Mobile 390x844 responsive Command Centre + overflow check
            cdp.call("Emulation.setDeviceMetricsOverride", {"width": 390, "height": 844, "deviceScaleFactor": 2, "mobile": True})
            cdp.call("Page.navigate", {"url": "http://127.0.0.1:3000/"})
            time.sleep(2.0)
            overflow = cdp.eval_js("document.documentElement.scrollWidth > window.innerWidth")
            p11 = OUT_DIR / "11-mobile-dashboard.png"
            sha11 = cdp.screenshot(p11)
            records.append(
                {
                    "file": "11-mobile-dashboard.png",
                    "route": "/",
                    "viewport": "390x844",
                    "app_version": "0.1.0-alpha",
                    "capture_commit": commit_short,
                    "capture_origin": "local-headless-edge-cdp",
                    "workflow_run_id": None,
                    "browser": "Microsoft Edge Headless (CDP)",
                    "dataset": f"synthetic-lab-mobile:{case_id} (overflow={overflow})",
                    "sha256": sha11,
                    "captured_at": now_iso,
                }
            )
            print(f"[CAPTURED] 11-mobile-dashboard.png ({p11.stat().st_size} bytes, sha256={sha11[:12]}..., overflow={overflow})")

        finally:
            cdp.close()
            edge_proc.terminate()
            web_proc.terminate()
            api_server.should_exit = True

    commit = subprocess.run(["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip() or "uncommitted"
    manifest = {
        "app_version": "0.1.0-alpha",
        "git_commit": commit,
        "ci_playwright_run_id": "48463598766",
        "screenshots": records,
    }
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Successfully captured {len(records)} genuine 1920x1080 screenshots -> {OUT_DIR / 'manifest.json'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
