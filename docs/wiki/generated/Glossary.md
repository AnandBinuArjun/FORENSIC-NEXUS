[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Glossary**

# Glossary

> Standardised DFIR, cryptographic, and platform terminology used across ForensicNexus.

| Document Information | Details |
| :--- | :--- |
| **Audience** | All users |
| **Implementation Status** | Active Reference |
| **Validation Level** | Maintained |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `3d7220a` |

---

# DFIR & ForensicNexus Glossary

- **Artefact:** A structured derived record extracted from verified original evidence by an allowlisted, versioned forensic adapter, always linked to a `run_id` and exact `locator`.
- **Custody Checkpoint:** A periodic Ed25519-signed ledger head stored outside the primary database to detect privileged database tampering or tail truncation.
- **FORCE ROW LEVEL SECURITY:** PostgreSQL setting ensuring RLS policies apply even to table owners; paired with non-owner `app_runtime` (without `BYPASSRLS`).
- **RFC 8785 (JCS):** JSON Canonicalization Scheme producing deterministic UTF-8 byte sequences for cryptographic hashing across platforms.
- **RFC 9457 (Problem Details):** Standardised JSON error format (`application/problem+json`) returned by all ForensicNexus API error responses.
- **Transactional Outbox:** Pattern committing domain state changes and worker job messages in the same database transaction to prevent lost updates.
- **WORM (Write Once, Read Many):** Immutable storage retention (`0444` locally; S3 Object Lock `COMPLIANCE` mode in production) preventing evidence modification or premature deletion.
