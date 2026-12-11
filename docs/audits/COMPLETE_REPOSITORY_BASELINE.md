# ForensicNexus Complete Repository Baseline Audit

**Audit Date:** 2026-12-11  
**Baseline Commit:** `2fca9bd16abd406db8ccb58ff5ac69c7e1461bf1`  
**Canonical Implementation Register:** `docs/validation/implementation-register.json`  
**Canonical Validation Register:** `docs/validation/validation-register.json`

## 1. Live GitHub Actions Workflow Status

| Workflow | Latest Run ID | Commit | Conclusion | Key Observations |
| :--- | :--- | :--- | :--- | :--- |
| **ForensicNexus CI** (`ci.yml`) | `48862060198` | `54bf75f` | **PASSED (7/7)** | PostgreSQL 16 `FORCE RLS`, RustFS Object Lock, `--network=none` sandbox, Next.js build, Chromium/Firefox/WebKit Playwright |
| **Supply-Chain Security & SAST** (`security.yml`) | `48862060190` | `54bf75f` | **PASSED** | CodeQL (Python + JS/TS), Bandit, `pip-audit` (`0` CVEs), `npm audit` (`0` CVEs), Gitleaks, Trivy config |
| **Documentation QA & Portal Build** (`documentation.yml`) | `48862064619` | `54bf75f` | **PASSED** | `validate_assets.py`, `validate_wiki.py`, `validate_repo_health.py`, `verify_readiness.py`, `mkdocs build --strict` |
| **Live Lab Validation** (`forensic-validation.yml`) | `48861702755` | `2fca9bd` | **PASSED (2/2)** | `forensic-engines-inventory` & live Ollama `qwen2.5:3b` 4-scenario smoke test |
| **Desktop CI** (`desktop-ci.yml`) | `48861702750` | `2fca9bd` | **FAILED** at Step 8 (`tauri build`) | Sidecar builds (`27.5 MB` Windows, `49.6 MB` Linux), staging, frontend build, and Linux/macOS Rust checks all **PASSED**. Fixed Tauri 2 directory resource flattening (`"resources/backend": "backend"`) & replaced inline staging with `scripts/desktop/stage_backend.py`. |
| **Staged Release Engineering** (`release.yml`) | `48853077536` | `93ca66f` | **FAILED** on Debian Bookworm OS CVEs (`web` **PASSED**) | Patched `services/api/Dockerfile`, `services/worker/Dockerfile`, `Dockerfile.forensics` with `apt-get upgrade` + `pip upgrade` in `2fca9bd`; fresh re-run pending maintainer dispatch. |

## 2. Per-Edition Release Classification

| Product Edition | Current Classification | Verified Capabilities | Remaining Blockers |
| :--- | :--- | :--- | :--- |
| **ForensicNexus Web** | **Alpha (`v0.1.0-alpha`)** | NEXUS UI (`Next.js 16.5.1`), 3-browser Playwright E2E, `8/8` session-isolation checks, `0` npm vulns, 15 verified screenshots | Manual WCAG 2.2 AA audit (`G-14`), independent UAT (`G-11`) |
| **ForensicNexus Enterprise** | **Alpha (`v0.1.0-alpha`)** | `PyJWT==2.15.1`, 5-role RBAC, PostgreSQL 16 `FORCE RLS` (CI), RustFS Object Lock (CI), `--network=none` sandbox (CI), 5 signed report formats | Dedicated Ubuntu 24.04 LTS staging drill (`G-15`), full-platform DR (`G-16`), external NIST CFReDS/Digital Corpora & Case 03 Volatility 3 (`G-09`, `G-10`), 100-scenario live AI eval, independent reviews (`G-11`) |
| **ForensicNexus CLI** | **Alpha (`v0.1.0-alpha`)** | `verify_manifest.py`, `verify_report.py`, `verify_release.py` (fail-closed Cosign + Trivy exception policy + gates), `generate_sbom.py`, `stage_backend.py`, `verify_installer.py` | Live end-to-end Cosign verification in `release.yml` pending clean container scan run |
| **ForensicNexus Desktop** | **Alpha (`v0.1.0-alpha.1` — Unsigned)** | Tauri 2 native shell, `@tauri-apps/api` Vite/TS IPC (`withGlobalTauri: false`), real HTTPS probes, Rust `RuntimeManager`, dialog-only file IPC, `0` npm vulns, Windows/Linux PyInstaller sidecars | Clean `tauri build` Windows EXE/MSI verification on CI after directory-mapping fix, clean Windows 11 installation test, full NEXUS Investigation Canvas integration, Windows Authenticode signing |
