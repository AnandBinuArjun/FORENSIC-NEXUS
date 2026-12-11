# Method validation register

Last updated: 2026-12-10 (API test suite and isolated Docker forensic-engine validation)

Container-image SBOM and vulnerability checks are release-engineering controls, not forensic methods; they do not alter the validation status of the methods listed here.

| Method | Version | Fixture digest / Vector | Expected | Observed | Reviewer | Status |
|---|---|---|---|---|---|---|
| `ingest.sha256` | `1.0.0` | NIST SHA-256 vectors (`""`, `"abc"`) + corrupt 1-byte upload | Exact SHA-256 & byte count; corrupt byte quarantined (`409`) | Passed (`test_sha256_known_vectors`, `test_corrupt_upload_quarantined_and_stale_reconciled`) | Automated Gate (Human review pending) | Validated (Lab fixtures) |
| `custody.jcs_ed25519` | `1.0.0` | RFC 8785 JCS vector + signed chain + tampered payload/file | Clean manifest passes offline verifier; tampering fails | Passed (`test_rfc8785_jcs_canonicalization_vectors`, `test_offline_verifier_detects_tampering_and_validates_clean_manifest`) | Automated Gate (Human review pending) | Validated (Lab fixtures) |
| `windows.evtx` (XML/JSONL) | `1.0.0` | Lab EVTX XML & JSONL fixtures + raw `ElfFile\0` negative | 3x identical canonical digests; binary `ElfFile\0` fails visibly | Passed (`test_evtx_determinism_3x_and_malformed_handling`, `test_phase2_to_5_end_to_end_pipeline`) | Automated Gate (Human review pending) | Validated (XML/JSONL only; binary EVTX unvalidated) |
| `file.metadata` | `1.0.0` | ZIP with `../escape.txt` traversal | Rejects path traversal safely without extraction | Passed (`test_archive_path_traversal_rejected`) | Automated Gate (Human review pending) | Validated (Lab fixtures) |
| `timeline.normalize` | `1.0.0` | Explicit `+02:00` offset & missing timezone timestamp | Explicit offset -> UTC; missing timezone -> `utc_time=None`, `timezone_assumed=False` | Passed (`test_timeline_strict_timezone_and_no_silent_utc`) | Automated Gate (Human review pending) | Validated (Lab fixtures) |
| `cloud.audit` | `1.0.0` | Lab AWS CloudTrail JSON fixture | Extracts event + provenance entity edge | Passed (`test_phase2_to_5_end_to_end_pipeline`) | Automated Gate (Human review pending) | Validated (Lab fixtures) |
| `network.pcap_email` | `1.0.0` | Minimal libpcap 1-packet fixture | Extracts packet timestamp, lengths, SHA-256 | Passed (`test_phase2_to_5_end_to_end_pipeline`) | Automated Gate (Human review pending) | Validated (Lab fixtures) |
| `malware.static` | `1.0.0` | Static PE header + URL bytes (zero execution) | Extracts magic, entropy, IPv4/URL IOCs | Passed (`test_phase2_to_5_end_to_end_pipeline`) | Automated Gate (Human review pending) | Validated (Lab fixtures) |
| `mobile_ot.import` | `1.0.0` | Lab OT Modbus CSV fixture | Extracts event + OT entity edge | Passed (`test_phase2_to_5_end_to_end_pipeline`) | Automated Gate (Human review pending) | Validated (Lab fixtures) |
| `disk.tsk_fls` / `disk.libewf_info` | `1.0.0` | Synthetic 64 KiB FAT12 image; `tools/run_lab_investigation_02.py` | Tool runs complete in the isolated image; repeat outputs must be compared before validation | Case 02 completed with three Sleuth Kit runs; custody manifest and signed PDF/DOCX verified. Run output digests were not compared. | Pending | **Unvalidated (Determinism not asserted)** |
| `memory.volatility3` | `1.0.0` | Volatility 3 `2.11.0` image inventory; no memory fixture | CLI starts with cache confined to writable `/tmp` tmpfs; memory analysis requires a validated fixture | `vol --help` passed with a read-only root filesystem and `HOME=/tmp`; no memory fixture was analyzed | Pending | **Unvalidated (No validated memory fixture)** |
| `timeline.plaso` / `host.dissect` / `network.zeek` / `network.tshark` / `malware.yara` / `malware.capa` | `1.0.0` | N/A (external binaries not installed on host) | Fails visibly with `tool_unavailable` | Allowlisted subprocess adapters implemented; binaries absent on host | Pending | **Unvalidated (Dependency unavailable)** |
