# Host Environment Discovery Report (Task 1)

**Discovery Date (UTC):** 2026-12-10  
**Git Commit:** `d95cc5a` (`origin/main`)

## 1. Local Development Host Inventory (Actual Measured Output)

| Component | Detected Value | Status |
|---|---|---|
| **Operating System** | `Windows-11-10.0.26300-SP0` (AMD64) | Available |
| **CPU Cores** | `8` logical processors | Available |
| **Storage (`C:`)** | `8.30 GB` free / `224.23 GB` total | **Constrained** (1 GiB benchmark safe; 10–50 GiB benchmarks blocked by disk space) |
| **Python** | `3.12.10` (`pytest 9.2.0`, `fastapi 0.165.0`, `cryptography 50.0.2`) | Available |
| **Node.js / npm** | `v26.13.0` / `npm.cmd 11.20.0` (`Next.js 16.5.1`) | Available |
| **Git** | `2.56.1.windows.1` | Available |
| **WSL2 / Ubuntu 24.04** | `wsl.exe` present, WSL not enabled (`The Windows Subsystem for Linux is not installed`) | **Unavailable (Requires Admin Install)** |
| **Docker / Compose** | `NOT_FOUND` | **Unavailable (Requires Admin Install)** |
| **PostgreSQL (`psql`)** | `NOT_FOUND` locally (verified live on PG `16.6-alpine` in GitHub Actions CI `d95cc5a`) | **Unavailable Locally / Live in CI** |
| **S3 Object Lock (`rustfs`)** | `NOT_FOUND` locally (verified live on `rustfs/rustfs:1.0.7-glibc` in GitHub Actions CI `d95cc5a`) | **Unavailable Locally / Live in CI** |
| **Ollama** | `NOT_FOUND` | **Unavailable** |
| **Playwright** | `NOT_FOUND` | **Unavailable** |
| **External DFIR Binaries (`fls`, `ewfinfo`, `vol`, `yara`, `zeek`, `tshark`)** | `NOT_FOUND` locally (`fls`, `ewfinfo`, `yara`, `vol` verified live inside `--network=none` `Dockerfile.forensics` in CI `d95cc5a`) | **Unavailable Locally / Live in CI** |

## 2. Exact Installation Instructions (Requires User/Administrator Approval)
1. **Enable WSL2 + Ubuntu 24.04 LTS (Admin PowerShell):**
   ```powershell
   wsl --install -d Ubuntu-24.04
   ```
2. **Install Docker Engine inside Ubuntu 24.04 (or Docker Desktop for Windows):** See [docs/WINDOWS_WSL_SETUP.md](../WINDOWS_WSL_SETUP.md) and [docs/LINUX_LAB_SETUP.md](../LINUX_LAB_SETUP.md).
3. **Install Playwright (User-level, no admin required, ~350 MB Chromium download):**
   ```bash
   pip install playwright && playwright install chromium
   ```
4. **Install Ollama (Local LLM inference, requires >=4 GB free disk per model):** Download from `https://ollama.com` on a host with >=30 GB free storage.
