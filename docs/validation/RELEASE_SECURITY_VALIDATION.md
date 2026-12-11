# Release Security Validation Evidence

**Last Updated:** 2026-12-11  
**Baseline Commit:** `93ca66fbf683d5dcda6b5321432af563c68f2398`  
**Classification:** **`v0.1.0-alpha` — Not Production-Ready**

## 1. Live Release & Desktop CI Execution Log

| Workflow / Run ID | Commit | Trigger / Scope | Observed Outcome | Diagnostic Findings & Notes |
| :--- | :--- | :--- | :--- | :--- |
| `release.yml` · `48846909607` | `4da7015` | `workflow_dispatch` | **FAILED** at Step 6 | Fail-closed SemVer / release-classification gate blocked invalid or non-alpha tag before any build or signing. |
| `release.yml` · `48847512021` | `4da7015` | `v0.1.0-alpha`, `publish_ghcr=false` | **BLOCKED BY TRIVY** on `forensic-nexus-web` (`api`/`worker`/`forensics` **PASSED**) | Blocking Trivy gate caught a fixable `CRITICAL` CVE in `node:22-alpine`. Remediated in `699c914` (`apk upgrade --no-cache` + stripped unused global `npm`/`npx`/`yarn` from runtime stage). |
| `release.yml` · `48853077536` | `93ca66f` | `v0.1.0-alpha`, `publish_ghcr=false` | **IN PROGRESS** (`validate-release-inputs` **PASSED**; 4 container builds & Trivy/exception policy scans running) | Tests remediated `forensic-nexus-web` image, `vulnerability-exceptions.json`, keyless Cosign signing, fail-closed `tools/verify_release.py`, and `gh attestation verify`. |
| `desktop-ci.yml` · `48852951410` | `8cccd5e` | Push to `main` | **IN PROGRESS** (Windows & Ubuntu frontend/security/sidecar jobs **PASSED**; Windows NSIS/MSI & Linux/macOS Tauri checks running) | Builds locked Vite/TS `@tauri-apps/api` bundle, PyInstaller `--onedir` sidecar + recursive SHA-256 manifest, and Windows x64 NSIS/MSI installers. |
| `ci.yml` · `48852951481` | `8cccd5e` | Push to `main` | **PASSED (7/7 jobs)** | PostgreSQL 16 `FORCE RLS`, RustFS Object Lock, `--network=none` sandbox, Next.js build, Chromium/Firefox/WebKit Playwright. |
| `security.yml` · `48852951316` | `8cccd5e` | Push to `main` | **PASSED (all jobs)** | CodeQL (Python + JS/TS), Bandit, `pip-audit` (`0` CVEs across API/Worker/Docs), `npm audit` (`0` CVEs), Gitleaks, Trivy config. |
| `documentation.yml` · `48852951465` | `8cccd5e` | Push to `main` | **PASSED** | `validate_assets.py`, `validate_wiki.py`, `validate_repo_health.py`, `verify_readiness.py`, `mkdocs build --strict`. |
| `forensic-validation.yml` · `48843381524` | `25bff67` | Push to `main` | **PASSED (2/2 jobs)** | `forensic-engines-inventory` & live Ollama `qwen2.5:3b` 4-scenario smoke test. |

## 2. Local Automated Suite
- `python -m pytest -q`: **`82 passed, 2 skipped`** (`15` release verification tests, `5` PyJWT algorithm-confusion tests, `6` desktop loopback IPC/Tauri security tests; PostgreSQL RLS & RustFS Object Lock run in Linux CI).
- `cd apps/desktop; npm.cmd run build`: **PASSED** (`tsc --noEmit && vite build`, `0` errors).
- `python tools/verify_readiness.py`, `python scripts/repository/validate_repo_health.py`, `python scripts/documentation/validate_assets.py`: **ALL PASSED**.
