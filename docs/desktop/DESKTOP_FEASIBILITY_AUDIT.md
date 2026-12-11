# ForensicNexus Desktop Feasibility Audit & Architecture Decision

**Audit Date:** 2026-12-11  
**Baseline Commit:** `f6fb304` (`76 passed, 2 skipped` local pytest; `15/15` release verification tests; `Next.js 16.5.1`)  
**Primary Delivery Milestone:** Windows 11 x64 (`ForensicNexus-Setup-x64.exe`, `ForensicNexus-x64.msi`)  
**Secondary Targets:** Ubuntu LTS (`.deb`, `.AppImage`), macOS (`.app`, `.dmg` — unsigned dev builds until Apple signing/notarisation credentials are provisioned)

## 1. Host Toolchain Audit (Current Windows Workstation)

| Tool / Runtime | Status on Local Windows Host | CI Build Runner Availability |
| :--- | :--- | :--- |
| **Python 3.12** | Installed (`Python 3.12.10`) | `windows-latest`, `ubuntu-latest`, `macos-latest` |
| **Node.js / npm** | Installed (`Node v26.13.0`) | `windows-latest`, `ubuntu-latest`, `macos-latest` |
| **Rust (`rustc` / `cargo`)** | **NOT INSTALLED** (blocked locally) | Pre-installed on GitHub Actions runners (`desktop-ci.yml`) |
| **PyInstaller** | **NOT INSTALLED** (blocked locally) | Installed in `desktop-ci.yml` / `desktop-release.yml` |
| **NSIS / WiX Toolset** | Not verified locally | Pre-installed on `windows-latest` for Tauri 2 bundling |

> **Honesty Rule:** Local Rust/Tauri compilation and `.exe`/`.msi` installer bundling are **BLOCKED** on this local Windows workstation due to missing `rustc`/`cargo`/`pyinstaller`. All Python desktop backend, loopback security, IPC token, manifest, and installer-verification logic is executed and verified locally (`pytest`), while native Rust compilation and platform installers execute in `.github/workflows/desktop-ci.yml` and `.github/workflows/desktop-release.yml`.

## 2. Next.js Compatibility & Frontend Reuse Analysis
- Inspected `apps/web/next.config.ts` (`output: "standalone"`, custom HTTP security headers) and all 4 routes (`/`, `/cases/[caseId]`, `/health`, `/studios`).
- **Why static export (`output: "export"`) was rejected:** `/cases/[caseId]` is a dynamic runtime route whose case UUIDs are created at investigation time, and `headers()` requires a server or proxy layer. Blindly converting `apps/web` to static export would break dynamic case navigation and weaken web security headers.
- **Architecture Decision:**
  1. Preserve `apps/web` completely intact for enterprise web & Docker deployments.
  2. Implement `apps/desktop/` as a **Tauri 2** native shell (`apps/desktop/src-tauri/`) with a dedicated, lightweight **NEXUS Desktop Control UI** (`apps/desktop/src/`) providing the branded native Splash Screen, 10-step First-Launch Setup Wizard, Engine Inventory, and Sanitised Diagnostics, while routing active investigations to the configured Enterprise Server (Mode A), managed local loopback backend (Mode B), or managed Docker Compose lab (Mode C).

## 3. Operating Modes & Honest Security Profile Disclosures

| Mode | Target User | Database & Storage | Forensic Engines | Security Limitations |
| :--- | :--- | :--- | :--- | :--- |
| **Mode A — Remote Enterprise Client** | Enterprise DFIR teams | Server-side PostgreSQL 16 `FORCE RLS` + S3 Object Lock | Server-side isolated Linux sandboxes | Requires HTTPS + valid TLS cert + OIDC IdP |
| **Mode B — Local Investigator Workstation** | Single-user offline triage | Local SQLite + `LocalDevVault` (`0444`) | Pure-Python allowlisted adapters only | **Not equivalent to PostgreSQL RLS or S3 WORM**; Linux-only engines (`fls`, `vol`, `yara`, `plaso`, `zeek`) disabled natively on Windows |
| **Mode C — Managed Forensic Lab** | Advanced local lab (Docker/WSL2) | Managed `docker-compose.prod.yml` (PostgreSQL + Object Lock + `--network=none` sandbox) | Full Linux containerised DFIR engines | Requires user-approved Docker/WSL2 installation; Docker socket never exposed to WebView JS or parsers |
