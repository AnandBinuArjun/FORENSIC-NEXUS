# Forensic Case Study Template & Planned Lab Exercises

> [!NOTE]
> Per `AGENTS.md` and documentation integrity rules, **no completed investigations are fabricated**. All scenarios below are **Planned Laboratory Exercises** until executed end-to-end against lawfully licensed datasets with recorded SHA-256 digests and independent reviewer sign-off.

## Standard Case Study Template
Every completed laboratory case study stored in `docs/case-studies/` must include:
1. **Investigation Objective & Authorised Scope**
2. **Dataset Provenance** (Source URL, licence, SHA-256 digest, independent ground truth)
3. **Evidence Inventory & Acquisition Method** (Tool, version, clock context, verified hashes)
4. **Analysis Methodology & Tool Versions** (`method_id@version`, run manifest IDs)
5. **Timeline Reconstruction** (UTC vs original timestamps, explicit missing-timezone notes)
6. **Verified Findings & Supporting Artefacts** (`artefact_id`, `locator`, competing explanations, independent reviewer)
7. **Custody Manifest & Offline Verification Output** (`tools/verify_manifest.py` command and stdout)
8. **Limitations & Reproducibility Instructions**

## Planned Laboratory Exercises (Unexecuted)
- **Exercise 01 — Evidence Integrity & Tamper Detection:** Ingest benign lab EVTX, verify offline manifest, tamper 1 byte, verify quarantine and verifier failure.
- **Exercise 02 — Windows Endpoint Logon & Suspicious PowerShell (EVTX XML/JSONL):** Extract Event IDs 4624/4625/4104, reconstruct timeline, build entity graph, peer-review finding, generate signed report.
- **Exercise 03 — AWS CloudTrail IAM Key Creation:** Ingest sanitised CloudTrail JSON export, extract `CreateAccessKey` event and identity-to-resource graph edge.
- **Exercise 04 — Static PE Triage & Prompt-Injection Defence:** Analyse benign lab PE sample statically (zero execution) and evaluate local AI citation & prompt-injection warnings.
- **Exercise 05 — OT/ICS Modbus Log Import:** Import authorised synthetic Modbus CSV export and verify timeline and OT device graph provenance.
