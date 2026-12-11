[Home](Home) &rsaquo; [Case-Study-Index](Case-Study-Index) &rsaquo; **Case 05 — Cloud Forensics**

# Case 05 — Cloud Forensics

> Reproducible laboratory case study sourced from docs/case-studies/CASE_05_CLOUD_FORENSICS.md.

| Document Information | Details |
| :--- | :--- |
| **Audience** | DFIR Investigators, Reviewers |
| **Implementation Status** | Executed (Synthetic) |
| **Validation Level** | Pending Independent Review |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `93ca66f` |

---

# Case 05 — Cloud Account Forensics Lab Investigation

**Status:** Executed on Synthetic AWS CloudTrail & Azure Activity Exports (`cloud.audit` Passed)  
**Authorisation Scope:** `LAB-CHARTER-05` (Synthetic AWS CloudTrail JSON and Azure Activity JSONL exports)  
**Independent Human Investigator Sign-Off:** **PENDING**

## Evidence Inventory
| Filename | SHA-256 | Size (Bytes) | Method |
| :--- | :--- | ---: | :--- |
| `aws_cloudtrail.json` | `629a00975b2916e8bec94d72be871126725455406b4d0ded8b26393d9ff58358` | 643 | `cloud.audit` |
| `azure_activity.jsonl` | `57e51d94a325d0bf3301676772a143245a205782762540ca455d74b051b0fcf5` | 227 | `cloud.audit` |

## Observed Execution Results (`tools/run_lab_investigation_05.py`)
- **Artefacts Extracted:** `4` normalised cloud audit records.
- **Timeline Events:** `4` UTC events:
  - `cloud.aws.ConsoleLogin`
  - `cloud.aws.AttachUserPolicy`
  - `cloud.aws.PutBucketPolicy`
  - `cloud.azure.Microsoft.Authorization/roleAssignments/write`
- **Knowledge Graph:** `6` entity nodes and `4` provenance-cited identity-to-resource edges.
- **Analytical Discipline:** Finding classified as `observed_fact` explicitly distinguishing suspicious privilege changes from confirmed unauthorised compromise pending change-ticket verification.
- **Offline Verification:** Custody manifest (`verify_manifest_dict`), signed PDF (`verify_report_dict`), and signed DOCX (`verify_report_dict`) all **PASSED**.

## Limitations
- Uses deterministic synthetic cloud audit exports rather than live multi-account tenant exports; read-only cloud API connector ingestion remains unvalidated against live AWS/Azure/GCP tenants.

## Reproduction
```bash
python tools/run_lab_investigation_05.py
```
