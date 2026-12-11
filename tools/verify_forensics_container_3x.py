#!/usr/bin/env python3
"""
Run inside the isolated --network=none --read-only Dockerfile.forensics container.
Verifies 3x deterministic Sleuth Kit (`disk.tsk_fls`) execution on a synthetic FAT12 RAW image
using only standard library + worker adapters (preserving least privilege with zero API deps).
"""

from __future__ import annotations

import hashlib
import struct
import sys
from pathlib import Path

sys.path.insert(0, "/app/services/worker")
from adapters.registry import ADAPTER_REGISTRY  # noqa: E402


def main() -> int:
    img = bytearray(512 * 128)
    img[0:3] = b"\xeb\x3c\x90"
    img[3:11] = b"FNEXLAB "
    struct.pack_into("<HBHBHHBHHHII", img, 11, 512, 1, 1, 2, 16, 128, 0xF0, 1, 18, 2, 0, 0)
    img[38] = 0x29
    img[54:62] = b"FAT12   "
    img[510:512] = b"\x55\xaa"
    img[512:515] = b"\xf0\xff\xff"
    img[1024:1027] = b"\xf0\xff\xff"

    entry0 = bytearray(32)
    entry0[0:11] = b"NOTES   TXT"
    entry0[11] = 0x20
    struct.pack_into("<HHI", entry0, 26, 2, 0, 12)
    img[1536:1568] = entry0

    p = Path("/tmp/fat12_ci.dd")
    p.write_bytes(bytes(img))

    adapter = ADAPTER_REGISTRY["disk.tsk_fls"]
    digests: list[str] = []
    for _ in range(3):
        res = adapter.run(p, {})
        assert res.status == "completed", f"disk.tsk_fls failed: {res}"
        digests.append(hashlib.sha256(str([a.payload for a in res.artefacts]).encode("utf-8")).hexdigest())

    assert len(set(digests)) == 1, f"Non-deterministic fls output: {digests}"
    print(f"3x disk.tsk_fls adapter PASSED deterministically (sha256={digests[0][:16]}...)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
