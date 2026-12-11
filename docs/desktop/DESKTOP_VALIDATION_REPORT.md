# ForensicNexus Desktop Validation Report

**Last Updated:** 2026-12-11  
**Baseline Commit:** `eae8aa1` (with Tauri backend resource bundling, native dialog-only IPC, and version binding verified locally)  
**Desktop Version:** `0.1.0-alpha.1` (`v0.1.0-alpha.1` — **Unsigned Alpha Development Build, Not Production-Ready**)

## 1. Build & Packaging Evidence

| Check / Artefact | Environment | Observed Result | Notes |
| :--- | :--- | :--- | :--- |
| **Desktop Vite + TypeScript Build** (`tsc --noEmit && vite build`) | Local Windows Node `v26.13.0` + GitHub Actions | **PASSED (`0` errors, `0` npm audit vulns)** | Uses official `@tauri-apps/api/core` with `withGlobalTauri: false` |
| **Desktop Security & IPC Tests** (`tests/desktop/test_desktop_security.py`) | Local Windows + CI (`windows-latest`, `ubuntu-latest`) | **PASSED (`7/7` tests)** | Enforces loopback-only bind, foreign Origin `403`, missing/wrong IPC token `401`, least-privilege capabilities, version binding, dialog-only file IPC |
| **Windows x64 Python Sidecar (`desktop-sidecar-windows-latest`)** | GitHub Actions `windows-latest` (Run `48852951410`) | **PASSED (`27,744,945 bytes`)** | Pinned `pyinstaller==6.12.0` `--onedir` bundle + recursive SHA-256 `backend-manifest.json` |
| **Linux x64 Python Sidecar (`desktop-sidecar-ubuntu-latest`)** | GitHub Actions `ubuntu-latest` (Run `48852951410`) | **PASSED (`50,660,833 bytes`)** | Pinned `pyinstaller==6.12.0` `--onedir` bundle + recursive SHA-256 `backend-manifest.json` |
| **Tauri 2 Rust Compile Checks** (`ubuntu-latest`, `macos-latest`) | GitHub Actions (Run `48852951410`) | **PASSED** | Native `cargo check` passed on both Linux and macOS |
| **Windows x64 NSIS `.exe` & WiX `.msi` with Bundled Backend** | GitHub Actions `windows-latest` (`desktop-ci.yml`) | **CONFIGURED — PENDING PUSH & CI EXECUTION** | `build-windows-installers` now downloads `desktop-sidecar-windows-latest`, verifies every file's SHA-256/platform/commit, and bundles via `tauri.conf.json` `bundle.resources` |

## 2. Signing Status & Remaining Blockers
- **Code Signing:** Windows Authenticode certificate and Apple Developer notarisation credentials are **not provisioned**; all generated desktop installers are explicitly labelled **Unsigned Alpha Development Builds**. Checksums (`SHA256SUMS-windows.txt`) are signed keyless via Sigstore Cosign and attested via GitHub Build Provenance in `desktop-release.yml` (distinct from Authenticode signing).
- **Clean Windows 11 Installation & End-to-End Investigation Testing:** Pending maintainer download and clean-machine execution of the CI-built Windows NSIS `.exe` / WiX `.msi` artefact after pushing this commit.
- **Full NEXUS Investigation Workspace Integration:** The desktop shell currently provides Mode A (Enterprise HTTPS probe), Mode B (Local Workstation launcher + native dialog SHA-256 hasher), Mode C (Docker prerequisite detection), and sanitised diagnostics; embedding/sharing the complete Next.js Investigation Canvas workspace inside the compiled desktop runtime remains an active alpha milestone.
