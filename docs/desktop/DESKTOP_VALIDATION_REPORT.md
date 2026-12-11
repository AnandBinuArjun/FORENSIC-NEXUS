# ForensicNexus Desktop Validation Report

**Last Updated:** 2026-12-11  
**Verified Commit:** `15dd0ae` (11-view NEXUS Desktop Workstation + Rust-held `desktop_api_request` IPC proxy)  
**Desktop Version:** `0.1.0-1` (WiX MSI-compatible numeric pre-release mapping to canonical `v0.1.0-alpha` — **Unsigned Alpha Pre-Release, Not Production-Ready**)

## 1. Build & Packaging Evidence

| Check / Artefact | Environment | Observed Result | Notes |
| :--- | :--- | :--- | :--- |
| **Desktop Vite + TypeScript Build** (`tsc --noEmit && vite build`) | Local Windows + GitHub Actions | **PASSED (`0` errors, `0` npm audit vulns)** | Uses official `@tauri-apps/api/core` with `withGlobalTauri: false`, zero `innerHTML` |
| **Desktop Security & IPC Tests** (`tests/desktop/test_desktop_security.py`) | Local Windows + CI (`windows-latest`, `ubuntu-latest`) | **PASSED (`10/10` tests)** | Enforces loopback-only bind, foreign Origin `403`, missing/wrong IPC token `401`, Rust-held token proxy, least-privilege capabilities, version binding, dialog-only file IPC |
| **Windows & Linux x64 Python Sidecars** | GitHub Actions Run `48889234023` (`15dd0ae`) | **PASSED** | Pinned `pyinstaller==6.12.0` `--onedir` bundle + recursive SHA-256 `backend-manifest.json` |
| **Tauri 2 Rust Compile Checks** (`ubuntu-latest`, `macos-latest`) | GitHub Actions Run `48889234023` (`15dd0ae`) | **PASSED** | Native `cargo check` passed on both Linux and macOS |
| **Windows x64 NSIS `.exe` & WiX `.msi` with Bundled Backend** | GitHub Actions Run `48889234023` & Release Run `48880256599` | **PASSED (CI Built & Published as Unsigned Alpha)** | Published on GitHub Release `v0.1.0-alpha` (`ForensicNexus_0.1.0-1_x64-setup.exe`, `ForensicNexus_0.1.0-1_x64_en-US.msi`, `SHA256SUMS-windows.txt`, Sigstore bundle, SLSA provenance) |

## 2. Signing Status & Remaining Blockers
- **Code Signing:** Windows Authenticode certificate and Apple Developer notarisation credentials are **not provisioned**; published Windows installers are explicitly labelled **Unsigned Alpha**. Checksums (`SHA256SUMS-windows.txt`) are signed keyless via Sigstore Cosign and attested via GitHub Build Provenance in `desktop-release.yml` (distinct from OS Authenticode signing).
- **Clean Windows 11 Installation & End-to-End Investigation Testing:** Pending maintainer execution on a clean Windows 11 x64 host without Python, Node.js, or Rust installed.
- **Desktop Enterprise OIDC PKCE & Full Native UI Parity:** Mode A currently probes HTTPS `/healthz` and `/readyz`; full system-browser OIDC PKCE and rich non-JSON investigation panels remain active Sprint 2 items.
