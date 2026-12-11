[Home](Home) &rsaquo; [Case-Study-Index](Case-Study-Index) &rsaquo; **Case 03 — Memory Forensics (Blocked)**

# Case 03 — Memory Forensics (Blocked)

> Reproducible laboratory case study sourced from docs/case-studies/CASE_03_MEMORY_FORENSICS.md.

| Document Information | Details |
| :--- | :--- |
| **Audience** | DFIR Investigators, Reviewers |
| **Implementation Status** | Blocked |
| **Validation Level** | Pending Independent Review |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `4da7015` |

---

# Case 03 — Memory Forensics Investigation

**Status:** **Blocked** (Volatility 3 `vol` binary, OS symbol tables, and authorised reference memory image absent on build host)  
**Authorisation Scope:** `LAB-CHARTER-03`  
**Independent Human Investigator Sign-Off:** **PENDING**

## Execution Verification (`tools/run_lab_investigation_03.py`)
Running `python tools/run_lab_investigation_03.py` on the current Windows 11 host fails closed and returns:

```json
{
  "case_title": "Case 03 — Memory Forensics Investigation",
  "status": "blocked",
  "reason": "Volatility 3 binary (`vol`) is not installed on PATH. Run inside infra/docker-compose.forensics.yml or a Linux lab host with Volatility 3 and symbol tables.",
  "vol_binary": null,
  "image_path": "datasets\\memory_reference.raw",
  "human_investigator_signoff": "PENDING"
}
```

## Mandatory Integrity Statement
- No process lists, DLL lists, network connections, or Volatility 3 outputs have been fabricated.
- To execute Case 03, run `tools/run_lab_investigation_03.py --image /path/to/authorised_memory.raw` on a Linux forensic host with Volatility 3 (`vol`) and matching ISF symbol tables installed.
