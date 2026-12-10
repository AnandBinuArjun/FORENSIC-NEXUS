# Large-File Streaming Benchmarks & AI/Deployment Validation (Task 15)

## 1. Local Streaming Ingest & SHA-256 Benchmarks (Windows 11 AMD64, 8 CPUs, Python `3.12.10`, `LocalDevVault`)

| Test Size | Stage (s / MiB/s) | Verify & Lock (s / MiB/s) | Re-Hash (s / MiB/s) | Peak Python Heap (`tracemalloc`) | SHA-256 Verified |
|---|---|---|---|---|---|
| **100 MiB** (`2026-12-10T01:56:35Z`) | `0.291 s` / `343.36 MiB/s` | `0.430 s` / `232.56 MiB/s` | `0.341 s` / `293.23 MiB/s` | **`1.01 MiB`** | Yes |
| **1,024 MiB (1 GiB)** (`2026-12-10T02:35:25Z`) | `3.220 s` / `318.03 MiB/s` | `7.389 s` / `138.59 MiB/s` | `30.154 s` / `33.96 MiB/s` | **`1.01 MiB`** | Yes |
| **10 GiB / 50 GiB** | **Blocked locally** (`8.30 GB` free on `C:`) | — | — | — | Pending Linux reference host |

> **Key Measured Finding:** Increasing evidence size 10&times; from 100 MiB to 1 GiB kept Python heap flat at **`1.01 MiB`**, confirming O(1) bounded-memory streaming.

## 2. S3 Multipart, Live AI & Multi-Container Deployment Status
- **S3 Object Lock Live Functional Test:** Verified live on Apache-2.0 RustFS (`rustfs/rustfs:1.0.7-glibc`) in GitHub Actions CI (`d95cc5a`), including `403 Forbidden` storage-enforced deletion refusal on `COMPLIANCE`-locked versions. Multi-GB S3 throughput benchmarks remain pending a dedicated Linux lab host.
- **Ollama Live Evaluation:** Local Ollama HTTP client + server-side citation ID guard verified with mock transport (`tests/test_hardening_extensions.py`); live Ollama daemon evaluation remains pending a host with Ollama installed.
