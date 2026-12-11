[Home](Home) &rsaquo; [Case-Study-Index](Case-Study-Index) &rsaquo; **Case 01 — Windows Endpoint Forensics**

# Case 01 — Windows Endpoint Forensics

> Reproducible laboratory case study sourced from docs/case-studies/CASE_01_WINDOWS_ENDPOINT_LAB.md.

| Document Information | Details |
| :--- | :--- |
| **Audience** | DFIR Investigators, Reviewers |
| **Implementation Status** | Executed (Synthetic) |
| **Validation Level** | Pending Independent Review |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `c69ac0d` |

---

# Case Study 01 — Windows Endpoint Lab Investigation (Executed & Reproducible)

**Execution Date (UTC):** 2026-12-10  
**Reproduce Command:** `python tools/run_lab_investigation_01.py`  
**Authorised Scope:** Synthetic deterministic laboratory artefacts (`LAB-CHARTER-01`, host `LAB-WIN11-01`). **Not live corporate data.**  
**Human Investigator Sign-Off:** **PENDING** (automated end-to-end lab execution only; not independent legal sign-off).

## 1. Evidence Inventory & Observed SHA-256 Digests
| Filename | Adapter (`method_id`) | Size (bytes) | Verified SHA-256 |
|---|---|---|---|
| `Security.jsonl` | `windows.evtx` | `274` | `85cdcb5742937d45cbc8c3e26b6db9683b15a1eb16378d0d8f3052f8defe0a35` |
| `History.sqlite` | `browser.sqlite` | `8,192` | `83aad13fb4302d3b36bca1f0a1004b65a7bce156b8a9207469080a0a2c9544ab` |
| `payload.lnk` | `windows.artefacts` | `76` | `116f62b13f44d5a6456a6699fbaa6fd34c3818ae424102b6b22ea9c5e6133f61` |
| `$I0001.bin` | `windows.artefacts` | `108` | `57427ae0c6fac51b2e156bc05f9649d1d917349549f4dddf366f1cfb2e2eddcc` |

## 2. Observed Extraction & Verification Results
- **Artefacts Extracted:** `5`
- **Timeline Events Reconstructed (`6`):** `browser.chromium.visit`, `windows.evtx.4624`, `windows.evtx.4688`, `windows.lnk.target_created`, `windows.lnk.target_modified`, `windows.recyclebin.deleted`.
- **Defect Caught & Fixed During Execution:** Fixed Windows `\\?\` extended-path URI handling in `services/worker/adapters/browser_adapter.py` so read-only `sqlite3` (`mode=ro&immutable=1`) opens vault objects cleanly on Windows.
- **Offline Custody Manifest Verification (`verify_manifest.py`):** **VERIFIED (`true`)**
- **Offline Signed PDF Report Verification (`verify_report.py --document`):** **VERIFIED (`true`, 788 bytes PDF 1.4)**
- **Alternative Explanations & Limitations:** Existence of LNK, browser URL, and Recycle Bin `$I` metadata alone does not definitively prove manual execution or malicious intent. Binary `ElfFile\0` EVTX, NTFS MFT, and Registry hives remain pending external reference dataset validation.
