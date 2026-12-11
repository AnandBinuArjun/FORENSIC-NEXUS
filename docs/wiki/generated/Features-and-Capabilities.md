[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Features and Capabilities**

# Features and Capabilities

> Domain-by-domain capability and validation maturity matrix.

| Document Information | Details |
| :--- | :--- |
| **Audience** | All users |
| **Implementation Status** | Implemented / Partial / Blocked |
| **Validation Level** | Tracked in validation-register.json |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `0085a49` |

---

# ForensicNexus — Complete Capabilities & Maturity Matrix

**Creator &amp; Lead Developer:** Anand Binu Arjun ([abarjun.online](https://abarjun.online))  
**Version:** `v0.1.0-alpha` &middot; **Licence:** Apache License 2.0

## Status Definitions
- **CI validated:** Executed automatically against live backing services or containers in GitHub Actions.
- **Laboratory validated:** Executed end-to-end against deterministic synthetic laboratory fixtures with offline verification.
- **Unit-tested:** Verified via automated unit/integration tests without live external runtime dependency.
- **Blocked:** Implementation exists, but live execution is blocked by missing host binaries, datasets, or external runtimes.
- **Planned:** Designed in specifications; not yet implemented.
- **Independent review pending:** Requires external human security, legal/DPO, or DFIR investigator acceptance.

| # | Capability | Implementation | Status | Validation Evidence |
|---:|---|---|---|---|
| 1 | Multi-Tenant Case Management &amp; RBAC | `services/api/app/routes/cases.py` | **CI validated** | `tests/test_api_phase1.py`, `tests/test_postgres_rls.py` |
| 2 | PostgreSQL 16 `FORCE ROW LEVEL SECURITY` | `database/migrations/001–003` | **CI validated** | `docs/validation/POSTGRESQL_SECURITY_RESULTS.md` |
| 3 | Two-Phase Streaming Evidence Acquisition | `services/api/app/routes/evidence.py` | **Laboratory validated** | `tools/benchmark_ingest.py` (1 GiB, `1.01 MiB` heap) |
| 4 | S3 Object Lock (`COMPLIANCE` + Legal Hold) | `services/api/app/vault.py` | **CI validated** (RustFS `1.0.7-glibc`) | `docs/validation/OBJECT_LOCK_VALIDATION.md` (AWS S3/MinIO pending) |
| 5 | Path-Hardened Local Development Vault | `services/api/app/vault.py` | **Unit-tested** | `tests/test_vault_security.py` (dev/offline only; not true WORM) |
| 6 | Cryptographic Chain of Custody (JCS + Ed25519) | `services/api/app/custody.py` | **Laboratory validated** | `tests/test_crypto_and_verifier.py` |
| 7 | Offline Custody Manifest Verifier | `tools/verify_manifest.py` | **Laboratory validated** | Cases 01, 02, 04, 05 |
| 8 | Isolated `--network=none` Parser Sandbox | `services/worker/sandbox_runner.py` | **CI validated** | `docs/validation/SANDBOX_VALIDATION.md` |
| 9 | Windows EVTX XML/JSONL Parsing | `services/worker/adapters/evtx_adapter.py` | **Laboratory validated** | `docs/case-studies/CASE_01_WINDOWS_ENDPOINT_LAB.md` |
| 10 | Windows LNK &amp; Recycle Bin `$I` Parsing | `services/worker/adapters/windows_artefacts_adapter.py` | **Laboratory validated** | `docs/case-studies/CASE_01_WINDOWS_ENDPOINT_LAB.md` |
| 11 | Binary EVTX (`python-evtx`), Prefetch, SRUM, Registry | `services/worker/adapters/` | **Blocked / Planned** | Pending `python-evtx` &amp; reference datasets |
| 12 | Browser SQLite Forensics (Chromium/Firefox) | `services/worker/adapters/browser_adapter.py` | **Laboratory validated** | `tests/test_hardening_extensions.py`, Case 01 |
| 13 | Disk Forensics (Sleuth Kit `fls`) | `services/worker/adapters/registry.py` | **CI validated** (FAT12) | `docs/case-studies/CASE_02_DISK_FORENSICS.md` |
| 14 | Disk Forensics (`libewf` E01) | `services/worker/adapters/registry.py` | **Blocked** | Pending `ewfinfo` + reference E01 image |
| 15 | Memory Forensics (Volatility 3) | `services/worker/adapters/registry.py` | **Blocked** | `docs/case-studies/CASE_03_MEMORY_FORENSICS.md` |
| 16 | Network Forensics (libpcap + Email `.eml`) | `services/worker/adapters/cloud_network_malware_mobile_adapters.py` | **Laboratory validated** | `docs/case-studies/CASE_04_NETWORK_FORENSICS.md` |
| 17 | Network Deep Dissection (Zeek / TShark) | `services/worker/adapters/registry.py` | **Blocked** | Pending container binaries &amp; reference PCAP |
| 18 | Cloud Forensics (AWS CloudTrail, Azure, GCP) | `services/worker/adapters/cloud_network_malware_mobile_adapters.py` | **Laboratory validated** | `docs/case-studies/CASE_05_CLOUD_FORENSICS.md` |
| 19 | Static Malware Inspection (PE/ELF + YARA) | `services/worker/adapters/` | **CI validated** (YARA 3&times;) | `forensics-sandbox-validation` |
| 20 | Imported Mobile &amp; OT/ICS Log Normalisers | `services/worker/adapters/cloud_network_malware_mobile_adapters.py` | **Unit-tested** | `tests/test_phases_2_to_5.py` |
| 21 | Strict Timezone-Preserving Timeline | `services/worker/adapters/base.py` | **Laboratory validated** | `tests/test_phases_2_to_5.py` |
| 22 | Provenance-Cited Entity Knowledge Graph | `services/api/app/routes/graph.py` | **Laboratory validated** | Case 05 (6 nodes, 4 edges) |
| 23 | Local-First AI Gateway &amp; Redaction | `services/api/app/routes/ai.py` | **Unit-tested** | Live Ollama model inference blocked on host |
| 24 | Multi-Page PDF 1.4 &amp; Unicode DOCX Reports | `services/api/app/report_exporters.py` | **Laboratory validated** | `tests/test_report_exporters.py` |
| 25 | Offline Signed Report Verifier (`--document`) | `tools/verify_report.py` | **Laboratory validated** | Key rotation, revocation, substitution, tamper tests |
| 26 | Independent Human Acceptance (`G-11`) | `docs/SECURITY_REVIEW_PACK.md` | **Independent review pending** | Security, DPO/legal, and DFIR UAT sign-off |
