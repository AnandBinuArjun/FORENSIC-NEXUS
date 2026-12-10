# Measured Performance Benchmarks

**Policy:** Only actual executed benchmarks with recorded host environment are published here. Larger-scale (1 GiB / 10 GiB S3 multipart, 1M-event PostgreSQL timeline search, and concurrent multi-investigator) benchmarks remain **Not Yet Measured** pending a dedicated Linux reference host.

## 1. Local Streaming Ingest & SHA-256 Benchmark (100 MiB)
- **Command:** `python tools/benchmark_ingest.py --size-mb 100`
- **Date (UTC):** `2026-12-10T01:56:35Z`
- **Host:** Windows 11 (AMD64), 8 CPU cores, Python `3.12.10`
- **Backend:** `LocalDevVault` (64 KiB streaming buffer, `os.fsync`)

| Stage | Duration (s) | Throughput (MiB/s) | Peak Python Heap (`tracemalloc`) | SHA-256 Verified |
|---|---|---|---|---|
| `stage_stream` (100 MiB) | `0.291` | `343.36` | `1.01 MiB` | Yes |
| `verify_and_lock` (100 MiB) | `0.430` | `232.56` | `1.01 MiB` | Yes |
| `compute_vault_digest` (100 MiB) | `0.341` | `293.23` | `1.01 MiB` | Yes |

## 2. Unmeasured Benchmarks (Pending Reference Lab Host)
- 1 GiB and 10 GiB S3 Object Lock multipart upload against live MinIO / AWS S3.
- 1M-event PostgreSQL 16 timeline search latency (`p50`/`p95` under 5 concurrent users).
- External DFIR binary (`fls`, `ewfinfo`, `vol`, `yara`) processing durations and peak RSS.
