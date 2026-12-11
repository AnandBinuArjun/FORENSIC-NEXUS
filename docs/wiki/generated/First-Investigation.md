[Home](Home) &rsaquo; [Home](Home) &rsaquo; **First Investigation**

# First Investigation

> Step-by-step walkthrough from OIDC sign-in to Ed25519-signed report verification.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Investigators, Evaluators |
| **Implementation Status** | Implemented |
| **Validation Level** | Laboratory Validated |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `3d7220a` |

---

## End-to-End Walkthrough (Authorised Synthetic Lab)

1. **Authenticate:** Sign in via the OIDC portal (`/`). Tokens are stored in `sessionStorage` only and purged automatically on Sign Out or HTTP `401`.
2. **Create Case:** Provide Title, Written Authority, Authorised Scope, and Retention Days.
3. **Acquire Evidence:** Open the Case Workspace (`/cases/[caseId]`), upload an evidence file in **Evidence & Hex** — SHA-256 is computed client-side, streamed into quarantine, and verified server-side.
4. **Inspect Bytes & Provenance:** Examine the paginated **Read-Only Hexadecimal Explorer** and right-hand **Trust Lens** + **Evidence DNA**.
5. **Queue Forensic Method:** Open **Jobs & Runs**, select verified evidence and an allowlisted adapter (e.g. `windows.evtx` or `cloud.audit`).
6. **Reconstruct Timeline & Graph:** Inspect **Timeline** (toggling Original vs Normalised UTC) and **Entity Graph**.
7. **Draft Finding & Peer Review:** Draft a cited finding in **Findings & Reports**; have a second distinct reviewer (`reviewer != author`) approve it.
8. **Generate & Verify Signed Report:** Export JSON, Markdown, HTML, PDF, or DOCX and verify offline:

```bash
python tools/verify_report.py --report exported_report.json --document exported_report.pdf
```
