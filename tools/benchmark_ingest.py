#!/usr/bin/env python3
"""
ForensicNexus Real Streaming Ingest & Hashing Benchmark (Task 11).
Generates a synthetic binary stream of --size-mb MiB (default 100 MiB), streams it through
LocalDevVault (stage_stream -> verify_and_lock -> compute_vault_digest), and reports genuine
measured throughput (MiB/s) and peak Python heap allocation (tracemalloc).
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import platform
import shutil
import sys
import tempfile
import time
import tracemalloc
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import AsyncIterator

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "services" / "api"))

from app.vault import LocalDevVault  # noqa: E402


async def _synthetic_stream(total_bytes: int, chunk_bytes: int = 1024 * 1024) -> AsyncIterator[bytes]:
    block = os.urandom(chunk_bytes)
    remaining = total_bytes
    while remaining > 0:
        to_send = min(remaining, chunk_bytes)
        yield block if to_send == chunk_bytes else block[:to_send]
        remaining -= to_send


async def run_benchmark(size_mb: int) -> dict[str, object]:
    total_bytes = size_mb * 1024 * 1024
    tmp_dir = Path(tempfile.mkdtemp(prefix="fn_bench_"))
    try:
        vault = LocalDevVault(tmp_dir / "vault")
        tracemalloc.start()

        t0 = time.perf_counter()
        staged = await vault.stage_stream(
            "bench-tenant", "bench-case", "bench-ev", "bench-sess", _synthetic_stream(total_bytes), max_bytes=total_bytes + 1024
        )
        t1 = time.perf_counter()

        locked = await vault.verify_and_lock(
            "bench-tenant", "bench-case", "bench-ev", staged.quarantine_key, datetime.now(timezone.utc) + timedelta(days=1)
        )
        t2 = time.perf_counter()

        v_sha, v_size = await vault.compute_vault_digest(locked.object_key, locked.object_version)
        t3 = time.perf_counter()

        _, peak_bytes = tracemalloc.get_traced_memory()
        tracemalloc.stop()

        assert v_sha == staged.sha256 == locked.sha256
        assert v_size == total_bytes

        return {
            "measured_at_utc": datetime.now(timezone.utc).isoformat(),
            "host_os": f"{platform.system()} {platform.release()} ({platform.machine()})",
            "python_version": platform.python_version(),
            "cpu_count": os.cpu_count(),
            "size_mib": size_mb,
            "stage_seconds": round(t1 - t0, 3),
            "stage_mib_per_sec": round(size_mb / max(t1 - t0, 1e-6), 2),
            "verify_and_lock_seconds": round(t2 - t1, 3),
            "verify_and_lock_mib_per_sec": round(size_mb / max(t2 - t1, 1e-6), 2),
            "rehash_seconds": round(t3 - t2, 3),
            "rehash_mib_per_sec": round(size_mb / max(t3 - t2, 1e-6), 2),
            "peak_python_heap_mib": round(peak_bytes / (1024 * 1024), 2),
            "sha256_verified": True,
        }
    finally:
        # Clean up read-only vault files safely
        for root, _, files in os.walk(tmp_dir):
            for name in files:
                p = Path(root) / name
                try:
                    os.chmod(p, 0o600)
                except OSError:
                    pass
        shutil.rmtree(tmp_dir, ignore_errors=True)


def main() -> int:
    parser = argparse.ArgumentParser(description="ForensicNexus streaming ingest & hashing benchmark")
    parser.add_argument("--size-mb", type=int, default=100)
    args = parser.parse_args()
    result = asyncio.run(run_benchmark(args.size_mb))
    print(json.dumps(result, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
