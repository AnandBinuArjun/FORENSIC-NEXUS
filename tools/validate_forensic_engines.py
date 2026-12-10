#!/usr/bin/env python3
"""
Task 7: Real External DFIR Engine & Sandbox Entrypoint 3x Repeatability Validator.
Executes inside the isolated --network=none --read-only Dockerfile.forensics container:
1. Validates YARA (yara) 3x repeatability against a known benign signature fixture.
2. Validates The Sleuth Kit (fls) 3x repeatability against a minimal valid FAT12 disk image
   containing a known file ('EVIDENCE.TXT').
3. Validates sandbox_entrypoint.py SHA-256 enforcement (matching digest PASS, wrong digest FAIL).
"""

from __future__ import annotations

import hashlib
import json
import shutil
import struct
import subprocess
import sys
import tempfile
import time
from pathlib import Path


def _build_minimal_fat12_image(path: Path) -> None:
    """Create a minimal 1440 KiB FAT12 disk image containing a single root file 'EVIDENCE.TXT'."""
    img = bytearray(1474560)  # Standard 1.44 MB FAT12 geometry
    # Boot sector (512 bytes)
    img[0:3] = b"\xeb\x3c\x90"
    img[3:11] = b"FNEXUS  "
    struct.pack_into("<H", img, 11, 512)  # Bytes per sector
    img[13] = 1  # Sectors per cluster
    struct.pack_into("<H", img, 14, 1)  # Reserved sectors
    img[16] = 2  # Number of FATs
    struct.pack_into("<H", img, 17, 224)  # Root dir entries
    struct.pack_into("<H", img, 19, 2880)  # Total sectors
    img[21] = 0xF0  # Media descriptor
    struct.pack_into("<H", img, 22, 9)  # Sectors per FAT
    struct.pack_into("<H", img, 24, 18)  # Sectors per track
    struct.pack_into("<H", img, 26, 2)  # Heads
    img[38] = 0x29
    img[54:62] = b"FAT12   "
    img[510:512] = b"\x55\xaa"

    # FAT1 & FAT2 media bytes + cluster 2 EOF
    for fat_off in (512, 512 + 9 * 512):
        img[fat_off : fat_off + 4] = b"\xf0\xff\xff\xff"

    # Root directory starts at sector 19 (offset 19 * 512 = 9728)
    root_off = 19 * 512
    content = b"FORENSICNEXUS_TSK_GROUND_TRUTH_FILE"
    img[root_off : root_off + 11] = b"EVIDENCETXT"
    img[root_off + 11] = 0x20  # Archive attribute
    struct.pack_into("<H", img, root_off + 26, 2)  # First cluster = 2
    struct.pack_into("<I", img, root_off + 28, len(content))

    # Data region starts at sector 33 (offset 33 * 512 = 16896)
    data_off = 33 * 512
    img[data_off : data_off + len(content)] = content
    path.write_bytes(bytes(img))


def run_validation() -> dict[str, object]:
    results: dict[str, object] = {}
    with tempfile.TemporaryDirectory(prefix="fn_eng_val_") as td:
        tmp = Path(td)

        # 1. YARA 3x deterministic execution
        yara_bin = shutil.which("yara")
        assert yara_bin, "yara binary missing"
        rule_path = tmp / "test.yar"
        rule_path.write_text('rule FN_Benign_Marker { strings: $a = "FNEXUS_YARA_MARKER_2026" condition: $a }', encoding="utf-8")
        sample_path = tmp / "sample.bin"
        sample_path.write_bytes(b"\x00\x01FNEXUS_YARA_MARKER_2026\x02\x03")

        yara_hashes = []
        t0 = time.perf_counter()
        for _ in range(3):
            p = subprocess.run([yara_bin, str(rule_path), str(sample_path)], capture_output=True, text=True, check=True)
            assert "FN_Benign_Marker" in p.stdout
            yara_hashes.append(hashlib.sha256(p.stdout.encode("utf-8")).hexdigest())
        assert yara_hashes[0] == yara_hashes[1] == yara_hashes[2]
        yara_ver = subprocess.run([yara_bin, "--version"], capture_output=True, text=True, check=True).stdout.strip()
        results["yara"] = {"version": yara_ver, "repeats": 3, "deterministic": True, "seconds": round(time.perf_counter() - t0, 3)}

        # 2. The Sleuth Kit (fls) 3x deterministic execution on FAT12 reference image
        fls_bin = shutil.which("fls")
        assert fls_bin, "fls binary missing"
        fat_img = tmp / "ref_fat12.raw"
        _build_minimal_fat12_image(fat_img)

        fls_hashes = []
        t1 = time.perf_counter()
        for _ in range(3):
            p = subprocess.run([fls_bin, "-r", str(fat_img)], capture_output=True, text=True, check=True)
            assert "EVIDENCE.TXT" in p.stdout, f"Expected EVIDENCE.TXT in fls output, got: {p.stdout!r}"
            fls_hashes.append(hashlib.sha256(p.stdout.encode("utf-8")).hexdigest())
        assert fls_hashes[0] == fls_hashes[1] == fls_hashes[2]
        fls_ver = subprocess.run([fls_bin, "-V"], capture_output=True, text=True, check=True).stdout.strip()
        results["sleuthkit_fls"] = {"version": fls_ver, "repeats": 3, "deterministic": True, "seconds": round(time.perf_counter() - t1, 3)}

        # 3. Sandbox entrypoint SHA-256 verification (PASS on match, FAIL on mismatch)
        ev_file = tmp / "meta.bin"
        ev_file.write_bytes(b"MZ_SANDBOX_TEST_DATA")
        ev_sha = hashlib.sha256(ev_file.read_bytes()).hexdigest()
        entry = Path("/app/services/worker/sandbox_entrypoint.py")
        if entry.exists():
            p_ok = subprocess.run(
                [sys.executable, str(entry), "--method-id", "file.metadata", "--evidence-path", str(ev_file), "--expected-sha256", ev_sha],
                capture_output=True,
                text=True,
                check=True,
            )
            parsed = json.loads(p_ok.stdout)
            assert parsed["status"] == "completed"
            p_bad = subprocess.run(
                [sys.executable, str(entry), "--method-id", "file.metadata", "--evidence-path", str(ev_file), "--expected-sha256", "0" * 64],
                capture_output=True,
                text=True,
                check=False,
            )
            assert p_bad.returncode == 3
            results["sandbox_entrypoint"] = {"hash_match_pass": True, "hash_mismatch_rejected": True}

    return results


if __name__ == "__main__":
    print(json.dumps(run_validation(), indent=2))
