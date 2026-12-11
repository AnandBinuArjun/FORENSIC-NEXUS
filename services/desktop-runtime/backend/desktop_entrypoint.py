"""
ForensicNexus Desktop Backend Entry Point (Mode B — Local Investigator Workstation).

Security invariants:
- Strictly binds ONLY to loopback (127.0.0.1 or ::1); rejects 0.0.0.0 or public interfaces.
- No development auto-reload, no default passwords, no bundled signing keys.
- Enforces per-launch 256-bit `X-Desktop-IPC-Token` authentication (via hmac.compare_digest)
  and strict `Origin` header allowlisting so malicious websites or unauthorised local processes
  cannot invoke loopback APIs (localhost is NEVER treated as a trusted boundary).
- Uses platform-appropriate user data directories (never temporary extraction directories).
- Explicitly enforces `CLOUD_AI_ENABLED=false` by default.
"""

from __future__ import annotations

import argparse
import hmac
import json
import os
import secrets
import signal
import socket
import sys
from pathlib import Path
from typing import Any

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

ROOT = Path(__file__).resolve().parents[3]
API_DIR = ROOT / "services" / "api"
if str(API_DIR) not in sys.path:
    sys.path.insert(0, str(API_DIR))

from app.config import Settings  # noqa: E402
from app.main import create_app  # noqa: E402

ALLOWED_LOOPBACK_HOSTS = frozenset({"127.0.0.1", "::1", "localhost"})
ALLOWED_DESKTOP_ORIGINS = frozenset(
    {
        "tauri://localhost",
        "http://tauri.localhost",
        "https://tauri.localhost",
    }
)


def validate_loopback_host(host: str) -> str:
    """Fail closed unless bind host is strictly a loopback address."""
    if host not in ALLOWED_LOOPBACK_HOSTS:
        raise ValueError(
            f"Desktop backend refuses non-loopback bind host {host!r}; must be one of {sorted(ALLOWED_LOOPBACK_HOSTS)}"
        )
    return host


def is_allowed_desktop_origin(origin: str | None) -> bool:
    """Allow only Tauri WebView origins or explicit loopback origins (rejects foreign websites)."""
    if not origin:
        return True
    if origin in ALLOWED_DESKTOP_ORIGINS:
        return True
    if origin.startswith(("http://127.0.0.1:", "http://localhost:")):
        return True
    return False


class DesktopLoopbackSecurityMiddleware(BaseHTTPMiddleware):
    """
    Enforces authenticated local IPC (`X-Desktop-IPC-Token`) and Origin validation
    on every non-liveness request so localhost is never an unauthenticated trust boundary.
    """

    def __init__(self, app: Any, *, ipc_token: str) -> None:
        super().__init__(app)
        if len(ipc_token) < 32:
            raise ValueError("Desktop IPC token must be at least 32 characters")
        self._ipc_token = ipc_token

    async def dispatch(self, request: Request, call_next: Any) -> Any:
        origin = request.headers.get("origin")
        if not is_allowed_desktop_origin(origin):
            return JSONResponse(
                status_code=403,
                content={
                    "type": "https://forensicnexus.org/errors/desktop-origin-denied",
                    "title": "Forbidden",
                    "status": 403,
                    "detail": "Cross-origin access to ForensicNexus Desktop loopback API is denied.",
                },
            )

        if request.url.path != "/healthz":
            provided = request.headers.get("x-desktop-ipc-token", "")
            if not provided or not hmac.compare_digest(provided, self._ipc_token):
                return JSONResponse(
                    status_code=401,
                    content={
                        "type": "https://forensicnexus.org/errors/desktop-ipc-unauthorized",
                        "title": "Unauthorized",
                        "status": 401,
                        "detail": "Valid X-Desktop-IPC-Token is required for desktop loopback API access.",
                    },
                )

        return await call_next(request)


def resolve_workstation_data_dir(custom_dir: Path | None = None) -> Path:
    """Resolve persistent per-user application data directory (never inside temp extraction dirs)."""
    if custom_dir is not None:
        base = custom_dir.resolve()
    elif os.name == "nt":
        local_app = os.environ.get("LOCALAPPDATA")
        base = (Path(local_app) / "ForensicNexus") if local_app else (Path.home() / "AppData" / "Local" / "ForensicNexus")
    elif sys.platform == "darwin":
        base = Path.home() / "Library" / "Application Support" / "ForensicNexus"
    else:
        xdg = os.environ.get("XDG_DATA_HOME")
        base = (Path(xdg) / "forensicnexus") if xdg else (Path.home() / ".local" / "share" / "forensicnexus")

    for sub in ("db", "vault", "checkpoints", "logs", "reports"):
        (base / sub).mkdir(parents=True, exist_ok=True)
    return base


def build_desktop_app(*, data_dir: Path, ipc_token: str) -> FastAPI:
    """Construct the hardened FastAPI workstation app with loopback IPC middleware."""
    resolved_dir = resolve_workstation_data_dir(data_dir)
    db_path = resolved_dir / "db" / "forensicnexus_workstation.db"
    settings = Settings(
        environment="development",
        database_url=f"sqlite+aiosqlite:///{db_path.as_posix()}",
        auth_mode="dev_local_jwks",
        vault_backend="local_worm",
        local_vault_dir=resolved_dir / "vault",
        checkpoint_dir=resolved_dir / "checkpoints",
        cloud_ai_enabled=False,
        ai_enabled_in_production=False,
        cors_origins=["tauri://localhost", "http://tauri.localhost", "https://tauri.localhost", "http://127.0.0.1:3000"],
    )
    app = create_app(settings)
    app.add_middleware(DesktopLoopbackSecurityMiddleware, ipc_token=ipc_token)
    return app


def pick_free_loopback_port(host: str = "127.0.0.1") -> int:
    """Bind an ephemeral loopback socket to select a conflict-free local port."""
    validate_loopback_host(host)
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind((host, 0))
        return int(sock.getsockname()[1])


def main() -> int:
    parser = argparse.ArgumentParser(description="ForensicNexus Desktop Managed Backend Runtime")
    parser.add_argument("--host", default="127.0.0.1", help="Loopback bind address (127.0.0.1 only)")
    parser.add_argument("--port", type=int, default=0, help="Port (0 selects an ephemeral free loopback port)")
    parser.add_argument("--data-dir", type=Path, default=None, help="Persistent workstation data directory")
    args = parser.parse_args()

    host = validate_loopback_host(args.host)
    port = args.port if args.port > 0 else pick_free_loopback_port(host)
    ipc_token = os.environ.get("FORENSICNEXUS_DESKTOP_IPC_TOKEN") or secrets.token_hex(32)
    data_dir = resolve_workstation_data_dir(args.data_dir)
    app = build_desktop_app(data_dir=data_dir, ipc_token=ipc_token)

    import uvicorn

    def _handle_signal(signum: int, _frame: Any) -> None:
        print(json.dumps({"event": "desktop_backend_stopping", "signal": signum}), flush=True)
        raise SystemExit(0)

    signal.signal(signal.SIGTERM, _handle_signal)
    signal.signal(signal.SIGINT, _handle_signal)

    # Emit structured readiness metadata (never prints ipc_token!)
    print(
        json.dumps(
            {
                "event": "desktop_backend_starting",
                "host": host,
                "port": port,
                "data_dir": str(data_dir),
                "mode": "local_workstation",
                "cloud_ai_enabled": False,
            }
        ),
        flush=True,
    )
    uvicorn.run(app, host=host, port=port, reload=False, log_level="warning")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
