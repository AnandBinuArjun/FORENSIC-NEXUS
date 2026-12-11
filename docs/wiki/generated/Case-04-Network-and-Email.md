[Home](Home) &rsaquo; [Case-Study-Index](Case-Study-Index) &rsaquo; **Case 04 — Network and Email Forensics**

# Case 04 — Network and Email Forensics

> Reproducible laboratory case study sourced from docs/case-studies/CASE_04_NETWORK_FORENSICS.md.

| Document Information | Details |
| :--- | :--- |
| **Audience** | DFIR Investigators, Reviewers |
| **Implementation Status** | Executed (Synthetic) |
| **Validation Level** | Pending Independent Review |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `05b21ac` |

---

# Case 04 — Network & Email Forensics Lab Investigation

**Status:** Executed on Synthetic libpcap & RFC 5322 EML Fixtures (Pure-Python `network.pcap_email` Passed; Zeek/TShark Blocked on Windows Host)  
**Authorisation Scope:** `LAB-CHARTER-04` (Synthetic libpcap v2.4 capture and RFC 5322 `.eml` message)  
**Independent Human Investigator Sign-Off:** **PENDING**

## Evidence Inventory
| Filename | SHA-256 | Size (Bytes) | Method |
| :--- | :--- | ---: | :--- |
| `lab_capture.pcap` | `75b294b16eef2ac113545219c656142cea61da2c513b818d9772600fb6d6aba4` | 257 | `network.pcap_email` |
| `phish_alert.eml` | `057da49beee16188d30857cbd546263f6677d7eed550bbe11e33e69b3042abe9` | 390 | `network.pcap_email` |

## Observed Execution Results (`tools/run_lab_investigation_04.py`)
- **Artefacts Extracted:** `4` (3 libpcap packet records + 1 RFC 5322 email header/body artefact).
- **Timeline Events:** `4` normalised UTC events (`email.message`, `network.pcap.packet`).
- **External Engines:** `zeek_available: false`, `tshark_available: false` on local Windows host.
- **Offline Verification:** Custody manifest (`verify_manifest_dict`), signed PDF (`verify_report_dict`), and signed DOCX (`verify_report_dict`) all **PASSED**.

## Limitations
- Pure-Python `network.pcap_email` extracts packet timestamps, lengths, and raw payload indicators; deep protocol dissection (DNS/HTTP/TLS JA3/SNI) requires Zeek and TShark inside an isolated Linux lab container.
- Synthetic lab fixtures are not a substitute for an external reference PCAP dataset.

## Reproduction
```bash
python tools/run_lab_investigation_04.py
```
