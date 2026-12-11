[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Custody Ledger**

# Custody Ledger

> Append-only RFC 8785 JCS + SHA-256 hash chain, Ed25519 signatures, external checkpoints, and legal holds.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Custodians, Auditors, Reviewers |
| **Implementation Status** | Implemented |
| **Validation Level** | Cryptographically Verified |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `4da7015` |

---

![Connected Cryptographic Custody Ledger](https://raw.githubusercontent.com/AnandBinuArjun/FORENSIC-NEXUS/main/docs/assets/screenshots/12-custody-ledger.png)

*Visual connected custody chain displaying prev_hash, event_hash, Ed25519 signatures, key IDs, and external checkpoints.*

See [Chain of Custody](Security-Architecture) for cryptographic specification and offline verification (`python tools/verify_manifest.py`).
