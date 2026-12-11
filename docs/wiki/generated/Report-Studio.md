[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Report Studio & Offline Verification**

# Report Studio & Offline Verification

> Cited findings, independent peer review, Ed25519-signed reports, and 5 export formats.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Investigators, Reviewers, Case Owners |
| **Implementation Status** | Implemented |
| **Validation Level** | Unit & Browser Verified |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `c69ac0d` |

---

![Findings and Forensic Report Studio](https://raw.githubusercontent.com/AnandBinuArjun/FORENSIC-NEXUS/main/docs/assets/screenshots/06-findings-reports.png)

*Draft cited findings, independent peer-review queue, and Ed25519-signed report certificates with JSON, Markdown, HTML, PDF, and DOCX exports.*

## Offline Verification Commands

```bash
python tools/verify_manifest.py --manifest exported_custody_manifest.json --evidence evidence_copy.bin
python tools/verify_report.py --report exported_report.json --document exported_report.pdf
```
