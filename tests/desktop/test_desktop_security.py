"""Desktop security & runtime regression tests (loopback IPC auth, origin checks, Tauri capabilities, installer verification)."""

from __future__ import annotations

import hashlib
import json
import secrets
import sys
from pathlib import Path

import httpx
import pytest
from httpx import ASGITransport

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "services" / "desktop-runtime" / "backend"))
sys.path.insert(0, str(ROOT / "scripts" / "desktop"))

from desktop_entrypoint import (  # noqa: E402
    build_desktop_app,
    is_allowed_desktop_origin,
    validate_loopback_host,
)
from verify_installer import verify_installer_artifact  # noqa: E402


def test_desktop_backend_refuses_non_loopback_bind_hosts() -> None:
    """Loopback backend must never bind to 0.0.0.0 or public interfaces."""
    assert validate_loopback_host("127.0.0.1") == "127.0.0.1"
    assert validate_loopback_host("::1") == "::1"
    for bad in ("0.0.0.0", "192.168.1.5", "10.0.0.1", "example.org", ""):
        with pytest.raises(ValueError):
            validate_loopback_host(bad)


def test_desktop_origin_allowlist_blocks_malicious_websites() -> None:
    """Malicious websites must be rejected from invoking loopback desktop APIs."""
    assert is_allowed_desktop_origin("tauri://localhost") is True
    assert is_allowed_desktop_origin("http://tauri.localhost") is True
    assert is_allowed_desktop_origin("http://127.0.0.1:3000") is True
    assert is_allowed_desktop_origin("https://evil.example") is False
    assert is_allowed_desktop_origin("http://attacker.local:8080") is False


@pytest.mark.asyncio
async def test_desktop_loopback_middleware_enforces_ipc_token_and_origin(tmp_path: Path) -> None:
    """Localhost is NOT a trusted boundary: missing/wrong IPC token returns 401; foreign Origin returns 403."""
    token = secrets.token_hex(32)
    app = build_desktop_app(data_dir=tmp_path / "workstation", ipc_token=token)

    async with app.router.lifespan_context(app):
        async with httpx.AsyncClient(transport=ASGITransport(app=app), base_url="http://127.0.0.1:8000") as client:
            # 1. Foreign website origin -> 403 Forbidden
            r_evil = await client.get(
                "/api/v1/system/security-posture",
                headers={"Origin": "https://malicious.example", "X-Desktop-IPC-Token": token},
            )
            assert r_evil.status_code == 403

            # 2. Missing IPC token -> 401 desktop-ipc-unauthorized
            r_notok = await client.get("/api/v1/system/security-posture", headers={"Origin": "tauri://localhost"})
            assert r_notok.status_code == 401
            assert "desktop-ipc-unauthorized" in r_notok.json()["type"]

            # 3. Wrong IPC token -> 401 desktop-ipc-unauthorized
            r_wrong = await client.get(
                "/api/v1/system/security-posture",
                headers={"Origin": "tauri://localhost", "X-Desktop-IPC-Token": "wrong-" + ("0" * 60)},
            )
            assert r_wrong.status_code == 401
            assert "desktop-ipc-unauthorized" in r_wrong.json()["type"]

            # 4. Valid IPC token + Tauri origin passes desktop middleware (reaches FastAPI Bearer auth)
            r_ok = await client.get(
                "/api/v1/system/security-posture",
                headers={"Origin": "tauri://localhost", "X-Desktop-IPC-Token": token},
            )
            assert r_ok.status_code == 401
            assert "desktop-ipc-unauthorized" not in str(r_ok.json())

            # 5. Liveness probe /healthz remains reachable from Tauri origin
            r_hz = await client.get("/healthz", headers={"Origin": "tauri://localhost"})
            assert r_hz.status_code == 200


def test_tauri_config_and_capabilities_enforce_least_privilege() -> None:
    """Verify Tauri 2 config, strict CSP, least-privilege capabilities, and safe desktop JS."""
    conf = json.loads((ROOT / "apps" / "desktop" / "src-tauri" / "tauri.conf.json").read_text(encoding="utf-8"))
    assert conf["app"]["withGlobalTauri"] is False
    csp = conf["app"]["security"]["csp"]
    assert "unsafe-eval" not in csp
    assert "frame-ancestors 'none'" in csp

    caps = json.loads(
        (ROOT / "apps" / "desktop" / "src-tauri" / "capabilities" / "default.json").read_text(encoding="utf-8")
    )
    perms = set(caps["permissions"])
    assert not any("shell" in p for p in perms), f"Arbitrary shell permission forbidden: {perms}"
    assert not any("fs:allow" in p for p in perms), f"Unrestricted FS permission forbidden: {perms}"

    js_text = (ROOT / "apps" / "desktop" / "src" / "main.ts").read_text(encoding="utf-8")
    assert '@tauri-apps/api/core' in js_text
    assert "window.__TAURI__" not in js_text
    assert "innerHTML" not in js_text
    assert "localStorage" not in js_text


def test_recursive_backend_manifest_hashes_all_files(tmp_path: Path) -> None:
    """Verify build_recursive_manifest records every file's size and SHA-256."""
    from build_backend import build_recursive_manifest

    bundle = tmp_path / "forensicnexus-backend"
    (bundle / "_internal").mkdir(parents=True)
    (bundle / "forensicnexus-backend.exe").write_bytes(b"MZ-binary-payload")
    (bundle / "_internal" / "lib.pyd").write_bytes(b"native-extension-bytes")

    manifest = build_recursive_manifest(bundle, binary_name="forensicnexus-backend.exe")
    assert manifest["schema_version"] == "2.0.0"
    assert manifest["file_count"] == 2
    paths = {f["path"] for f in manifest["files"]}
    assert paths == {"forensicnexus-backend.exe", "_internal/lib.pyd"}


def test_desktop_version_binding_resource_mapping_and_dialog_only_ipc() -> None:
    """Verify consistent WiX-compatible 0.1.0-1 version across Cargo/Tauri/npm, bundled backend resources, and no arbitrary path IPC."""
    pkg = json.loads((ROOT / "apps" / "desktop" / "package.json").read_text(encoding="utf-8"))
    tauri_conf = json.loads((ROOT / "apps" / "desktop" / "src-tauri" / "tauri.conf.json").read_text(encoding="utf-8"))
    cargo_toml = (ROOT / "apps" / "desktop" / "src-tauri" / "Cargo.toml").read_text(encoding="utf-8")

    assert pkg["version"] == tauri_conf["version"] == "0.1.0-1"
    assert 'version = "0.1.0-1"' in cargo_toml
    # WiX MSI requires optional pre-release identifier to be numeric-only <= 65535
    if "-" in tauri_conf["version"]:
        pre = tauri_conf["version"].split("-", 1)[1]
        assert pre.isdigit() and int(pre) <= 65535, f"WiX MSI incompatible pre-release: {pre}"

    resources = tauri_conf["bundle"].get("resources", {})
    assert "resources/backend-manifest.json" in resources
    assert "resources/backend" in resources

    commands_rs = (ROOT / "apps" / "desktop" / "src-tauri" / "src" / "commands.rs").read_text(encoding="utf-8")
    assert "pub async fn select_and_hash_evidence" in commands_rs
    assert "blocking_pick_file" in commands_rs
    assert "pub async fn compute_evidence_sha256" not in commands_rs


def test_stage_backend_verifies_recursive_hashes_and_rejects_tampering_or_extras(tmp_path: Path) -> None:
    """Verify scripts/desktop/stage_backend.py preserves nested dirs and fails closed on tampering or extra files."""
    from build_backend import build_recursive_manifest
    from stage_backend import stage_backend_resources

    src_dir = tmp_path / "src_backend"
    (src_dir / "_internal" / "nested").mkdir(parents=True)
    (src_dir / "forensicnexus-backend.exe").write_bytes(b"MZ-valid-exe")
    (src_dir / "_internal" / "nested" / "mod.pyd").write_bytes(b"pyd-bytes")

    manifest = build_recursive_manifest(src_dir, binary_name="forensicnexus-backend.exe")
    manifest["platform"] = "windows"
    manifest["source_commit"] = "a" * 40
    m_path = tmp_path / "backend-manifest.json"
    m_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    # 1. Valid staging preserves nested tree
    out_dir = tmp_path / "staged"
    ok = stage_backend_resources(
        manifest_src=m_path,
        backend_src_dir=src_dir,
        target_resources_dir=out_dir,
        expected_platform="windows",
        expected_version="0.1.0-1",
        expected_commit="a" * 40,
    )
    assert ok["verified"] is True, ok["errors"]
    assert ok["verified_files"] == 2
    assert (out_dir / "backend" / "_internal" / "nested" / "mod.pyd").is_file()

    # 2. Unexpected extra file fails closed
    (src_dir / "rogue.dll").write_bytes(b"unverified")
    bad_extra = stage_backend_resources(
        manifest_src=m_path,
        backend_src_dir=src_dir,
        target_resources_dir=tmp_path / "staged2",
        expected_platform="windows",
    )
    assert bad_extra["verified"] is False
    assert any("Unexpected unverified file" in e for e in bad_extra["errors"])
    (src_dir / "rogue.dll").unlink()

    # 3. Modified binary fails closed
    (src_dir / "forensicnexus-backend.exe").write_bytes(b"MZ-TAMPERED")
    bad_hash = stage_backend_resources(
        manifest_src=m_path,
        backend_src_dir=src_dir,
        target_resources_dir=tmp_path / "staged3",
    )
    assert bad_hash["verified"] is False
    assert any("Size mismatch" in e or "SHA-256 mismatch" in e for e in bad_hash["errors"])


def test_desktop_installer_verifier_detects_tampering_and_bad_extensions(tmp_path: Path) -> None:
    """Verify scripts/desktop/verify_installer.py accepts valid installers and rejects tampered/bad files."""
    installer = tmp_path / "ForensicNexus-Setup-x64.exe"
    payload = b"MZ" + (b"\x00" * 4096)
    installer.write_bytes(payload)
    sha = hashlib.sha256(payload).hexdigest()

    ok = verify_installer_artifact(installer, expected_sha256=sha)
    assert ok["verified"] is True

    bad_sha = verify_installer_artifact(installer, expected_sha256="0" * 64)
    assert bad_sha["verified"] is False
    assert any("SHA-256 mismatch" in e for e in bad_sha["errors"])

    bad_ext = tmp_path / "evil.bat"
    bad_ext.write_bytes(payload)
    res_ext = verify_installer_artifact(bad_ext)
    assert res_ext["verified"] is False
    assert any("Unsupported desktop installer extension" in e for e in res_ext["errors"])


def test_desktop_ci_windows_staging_uses_valid_pwsh_syntax_and_rejects_backslashes(tmp_path: Path) -> None:
    """Regression test for Desktop CI run 48863742114 / 48864758044 Windows staging failure."""
    from stage_backend import stage_backend_resources

    ci_yml = (Path(__file__).resolve().parents[2] / ".github" / "workflows" / "desktop-ci.yml").read_text(encoding="utf-8")
    assert "--expected-commit $env:SOURCE_COMMIT" in ci_yml
    assert "python scripts/desktop/stage_backend.py \\" not in ci_yml

    src_dir = tmp_path / "backend"
    src_dir.mkdir()
    (src_dir / "app.exe").write_bytes(b"MZ")
    bad_manifest = tmp_path / "backend-manifest.json"
    bad_manifest.write_text(
        json.dumps(
            {
                "schema_version": "2.0.0",
                "platform": "windows",
                "backend_version": "0.1.0-1",
                "source_commit": "b" * 40,
                "files": [
                    {
                        "path": "sub\\app.exe",
                        "size_bytes": 2,
                        "sha256": hashlib.sha256(b"MZ").hexdigest(),
                    }
                ],
            }
        ),
        encoding="utf-8",
    )
    res = stage_backend_resources(
        manifest_src=bad_manifest,
        backend_src_dir=src_dir,
        target_resources_dir=tmp_path / "out",
        expected_platform="windows",
        expected_version="0.1.0-1",
        expected_commit="b" * 40,
    )
    assert res["verified"] is False
    assert any("Unsafe relative path" in e for e in res["errors"])


def test_desktop_investigation_workspace_has_zero_innerhtml_and_rust_held_ipc_proxy() -> None:
    """Sprint 2 regression test: full NEXUS desktop views, zero innerHTML, Rust-held IPC token proxy."""
    main_ts = (ROOT / "apps" / "desktop" / "src" / "main.ts").read_text(encoding="utf-8")
    index_html = (ROOT / "apps" / "desktop" / "index.html").read_text(encoding="utf-8")
    runtime_rs = (ROOT / "apps" / "desktop" / "src-tauri" / "src" / "runtime.rs").read_text(encoding="utf-8")

    assert "innerHTML" not in main_ts
    assert "dangerouslySetInnerHTML" not in main_ts
    assert "FORENSICNEXUS_DESKTOP_IPC_TOKEN" not in main_ts
    assert 'invoke<ProxyApiResponse>("desktop_api_request"' in main_ts

    for view_id in (
        "view-setup",
        "view-command",
        "view-cases",
        "view-evidence",
        "view-timeline",
        "view-findings",
        "view-custody",
        "view-reports",
        "view-studios",
        "view-copilot",
        "view-diagnostics",
    ):
        assert f'id="{view_id}"' in index_html, f"Missing desktop view {view_id}"

    assert "pub fn proxy_api_request" in runtime_rs
    assert "pub fn is_allowed_desktop_api_path" in runtime_rs
    assert "reqwest::redirect::Policy::none()" in runtime_rs
    assert "MAX_REQUEST_BYTES" in runtime_rs
    assert "MAX_RESPONSE_BYTES" in runtime_rs
    assert 'lower.contains("%2e")' in runtime_rs
    assert "lifecycle_lock" in runtime_rs
    assert 'X-Desktop-IPC-Token' in runtime_rs
    assert "function renderStructuredTable" in main_ts


def test_desktop_proxy_allowlist_matches_openapi_and_blocks_destructive_routes() -> None:
    """Sprint 5 regression test: Rust IPC proxy permits real investigation routes and blocks destructive endpoints."""
    runtime_rs = (ROOT / "apps" / "desktop" / "src-tauri" / "src" / "runtime.rs").read_text(encoding="utf-8")
    for required in ('"events"', '"audit"', '"runs"', '"findings"', '"reports"', '"finalize"', '"/ai/query"'):
        assert required in runtime_rs, f"Missing investigation route allowlist entry {required}"
    for forbidden in ('"dispose"', '"memberships"', '"hold"'):
        assert forbidden not in runtime_rs, f"Destructive/admin route {forbidden} must not be allowlisted in desktop IPC proxy"


def test_desktop_workstation_data_dir_persists_across_restarts(tmp_path: Path) -> None:
    """Verify persistent workstation subdirs survive backend re-initialisation without using temp dirs."""
    from desktop_entrypoint import resolve_workstation_data_dir

    custom = tmp_path / "persistent_workstation"
    first = resolve_workstation_data_dir(custom)
    marker = first / "db" / "restart-marker.txt"
    marker.write_text("persisted-case-state", encoding="utf-8")
    second = resolve_workstation_data_dir(custom)
    assert first == second
    assert marker.read_text(encoding="utf-8") == "persisted-case-state"
    for sub in ("db", "vault", "checkpoints", "logs", "reports"):
        assert (second / sub).is_dir()


def test_desktop_ui_wires_real_openapi_investigation_workflow() -> None:
    """Sprint 1 regression test: Desktop UI uses real OpenAPI /events & /audit routes and wires end-to-end POST actions."""
    main_ts = (ROOT / "apps" / "desktop" / "src" / "main.ts").read_text(encoding="utf-8")
    index_html = (ROOT / "apps" / "desktop" / "index.html").read_text(encoding="utf-8")

    # Verify stale non-OpenAPI subpaths were replaced with real OpenAPI routes
    assert 'loadCaseTable("events"' in main_ts
    assert 'loadCaseTable("audit"' in main_ts
    assert 'loadCaseTable("timeline"' not in main_ts
    assert 'loadCaseTable("custody"' not in main_ts

    # Verify real investigator POST actions are wired through Rust desktop_api_request proxy
    for btn_id in ("btn-register-evidence", "btn-create-finding", "btn-generate-report", "btn-launch-run"):
        assert f'id="{btn_id}"' in index_html, f"Missing button {btn_id} in desktop index.html"
        assert btn_id in main_ts, f"Missing handler for {btn_id} in desktop main.ts"

    for suffix in ("/evidence", "/findings", "/reports", "/runs"):
        assert suffix in main_ts

    # Security invariants preserved
    assert "innerHTML" not in main_ts
    assert "localStorage" not in main_ts
    assert "window.__TAURI__" not in main_ts
