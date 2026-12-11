[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Evidence Vault, Evidence DNA & Trust Lens**

# Evidence Vault, Evidence DNA & Trust Lens

> Two-phase streaming acquisition, SHA-256 verification, Evidence DNA, Trust Lens, and paginated Hex Explorer.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Custodians, Examiners |
| **Implementation Status** | Implemented |
| **Validation Level** | CI & Browser Validated |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `93ca66f` |

---

![Evidence Vault, Hex Explorer, and Trust Lens](https://raw.githubusercontent.com/AnandBinuArjun/FORENSIC-NEXUS/main/docs/assets/screenshots/03-case-workspace.png)

*Evidence Acquisition Wizard, Case Evidence Vault, Paginated Read-Only Hex Explorer, Evidence DNA, and Trust Lens.*

## Storage Distinction (Critical)

- **Production (`S3ObjectLockVault`):** S3-compatible bucket with Object Lock `COMPLIANCE` mode and version-pinned reads.
- **Development (`LocalDevVault`):** Local filesystem `0444` read-only staging — **not** compliance-mode WORM storage.

## Evidence DNA Disclaimer

Evidence DNA (`apps/web/src/components/EvidenceDNA.tsx`) renders deterministic visual bars derived from the evidence SHA-256 digest to aid rapid human recognition. It is a **visual representation only** and never replaces the full 64-character SHA-256 digest shown immediately beneath it.
