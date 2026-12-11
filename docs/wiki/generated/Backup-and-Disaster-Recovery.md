[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Backup and Disaster Recovery**

# Backup and Disaster Recovery

> PostgreSQL backup/restore drill evidence and full-platform recovery runbook.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Operators, SREs |
| **Implementation Status** | Partial (DB DR in CI) |
| **Validation Level** | Full-Platform DR Pending Staging |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `4da7015` |

---

# ForensicNexus Backup & Recovery Procedure (FN-10)

**Target RPO / RTO (Initial):** Metadata RPO 24h / RTO 8h (per `PRD.md`).

## 1. Backup Scope
A valid backup set must include all four components atomically or consistently:
1. **PostgreSQL database** (`pg_dump --format=custom` of `forensicnexus`).
2. **Immutable Evidence Vault** (S3 Object Lock bucket replication or WORM volume snapshot).
3. **External Custody Checkpoints** (`custody_checkpoints` WORM store).
4. **Verification Public Keys** (and encrypted KMS key recovery material).

## 2. Restore Drill Procedure
1. Provision clean PostgreSQL 16 instance and restore database dump (`pg_restore`).
2. Restore evidence vault objects and verify `object_version` presence.
3. Restore external custody checkpoint files.
4. For each sampled `verified` evidence item:
   - Export its signed manifest via `POST /api/v1/cases/{case_id}/evidence/{evidence_id}/export-manifest`.
   - Run the independent offline verifier against the restored evidence bytes:
     ```bash
     python tools/verify_manifest.py --manifest exported_manifest.json --evidence-file restored_evidence.bin
     ```
5. Confirm exit code `0`, zero chain/signature errors, and `uncheckpointed_tail` matches expected checkpoint interval.
6. Record drill date, host, operator, and observed command output in the operational log.
