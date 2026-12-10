# Forensic Engine Validation Results (Task 7)

**Last Updated:** 2026-12-10

| Engine / Adapter | Method ID | Validation Environment | 3x Repeatability | Status |
|---|---|---|---|---|
| **ForensicNexus EVTX XML/JSONL** | `windows.evtx` | Local + CI pytest | Verified (`test_evtx_determinism_3x_and_malformed_handling`) | Validated (Lab fixtures; binary `ElfFile\0` pending) |
| **ForensicNexus Browser SQLite** | `browser.sqlite` | Local + CI pytest | Verified (`test_browser_sqlite_chromium_and_firefox_3x_deterministic`) | Validated (Chromium/Firefox lab SQLite) |
| **ForensicNexus Windows `.lnk` / `$I`** | `windows.artefacts` | Local + CI pytest | Verified (`test_windows_lnk_and_recycle_bin_i_parsers`) | Validated (Lab binary fixtures) |
| **ForensicNexus File Metadata / Safe ZIP** | `file.metadata` | Local + CI pytest | Verified (`test_archive_path_traversal_rejected`) | Validated (Lab fixtures) |
| **ForensicNexus Cloud / PCAP / EML / Static PE / OT** | `cloud.audit`, `network.pcap_email`, `malware.static`, `mobile_ot.import` | Local + CI pytest | Verified (`test_phase2_to_5_end_to_end_pipeline`) | Validated (Lab fixtures) |
| **The Sleuth Kit (`fls`)** | `disk.tsk_fls` | `Dockerfile.forensics` (`--network=none`) via `tools/validate_forensic_engines.py` | Automated 3x FAT12 reference image test wired in CI | **CI Validation Pending Push** (NIST CFReDS pending) |
| **YARA (`yara`)** | `malware.yara` | `Dockerfile.forensics` (`--network=none`) via `tools/validate_forensic_engines.py` | Automated 3x benign signature test wired in CI | **CI Validation Pending Push** |
| **libewf, Volatility 3, Plaso, Dissect, Zeek, TShark, capa** | `disk.libewf_info`, `memory.volatility3`, etc. | `Dockerfile.forensics` | Binary presence checked for `ewfinfo`/`vol`; reference dataset tests pending | **Unvalidated** |
