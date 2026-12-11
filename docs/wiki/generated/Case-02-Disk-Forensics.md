[Home](Home) &rsaquo; [Case-Study-Index](Case-Study-Index) &rsaquo; **Case 02 — Disk Forensics**

# Case 02 — Disk Forensics

> Reproducible laboratory case study sourced from docs/case-studies/CASE_02_DISK_FORENSICS.md.

| Document Information | Details |
| :--- | :--- |
| **Audience** | DFIR Investigators, Reviewers |
| **Implementation Status** | Executed (Synthetic) |
| **Validation Level** | Pending Independent Review |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `05b21ac` |

---

# Case 02 — Disk Forensics Lab Investigation

**Status:** Executed on Synthetic FAT12 RAW Image (Local Host: `file.metadata` Passed; Sleuth Kit `fls` Blocked on Windows Host, Executed in Linux CI Sandbox)  
**Authorisation Scope:** `LAB-CHARTER-02` (Synthetic 64 KiB FAT12 RAW disk image)  
**Independent Human Investigator Sign-Off:** **PENDING**

## Evidence Inventory
| Filename | SHA-256 | Size (Bytes) | Format |
| :--- | :--- | ---: | :--- |
| `lab_fat12_disk.dd` | `56b7fc364c11098c3c7cca3061c6f275a348babdb0cf452ca43e11e8125ae90f` | 65,536 | Synthetic FAT12 RAW (`NOTES.TXT` active, `?ECRET.TXT` `0xE5` deleted entry) |

## Observed Execution Results (`tools/run_lab_investigation_02.py`)
- **Acquisition & Custody:** Ingested via two-phase streaming upload; offline RFC 8785 JCS + Ed25519 custody verification (`verify_manifest_dict`) **PASSED**.
- **Metadata Extraction (`file.metadata` v1.0.0):** Extracted `1` artefact with verified SHA-256 and entropy.
- **Sleuth Kit (`disk.tsk_fls` v1.0.0 — 3x Repeatability):**
  - On local Windows 11 host (`fls` not installed): failed closed `3/3` times (`["failed", "failed", "failed"]`).
  - In GitHub Actions Linux `--network=none` container (`Dockerfile.forensics` with Sleuth Kit `fls`): validated 3x deterministic execution in `forensics-sandbox-validation`.
- **Signed Reports:** Multi-page PDF and OOXML DOCX generated with Ed25519 `export_binding`; both passed offline verification (`verify_report_dict`).

## Limitations & Alternative Explanations
- This investigation uses a deterministic synthetic 64 KiB FAT12 image, not a multi-gigabyte NIST CFReDS or Digital Corpora NTFS/E01 reference image.
- Deleted-file recovery via `fls`/`icat` requires the isolated Linux forensic container (`Dockerfile.forensics`) and has not yet been validated against an external NTFS/E01 reference ground-truth dataset.

## Reproduction
```bash
python tools/run_lab_investigation_02.py
```
