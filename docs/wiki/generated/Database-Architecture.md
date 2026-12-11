[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Database Architecture & Evidence Schema**

# Database Architecture & Evidence Schema

> PostgreSQL 16 schema, FORCE ROW LEVEL SECURITY policies, append-only triggers, and evidence data model.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Database & Backend Engineers |
| **Implementation Status** | Implemented |
| **Validation Level** | CI PostgreSQL 16 Validated |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `0085a49` |

---

# Evidence & Provenance Schema

**Status:** Implemented in PostgreSQL Migrations (`001_core.sql`, `002_rls_and_governance.sql`, `003_phases_2_to_5.sql`) & SQLAlchemy Models (`services/api/app/models.py`)

## 1. Entity Relationship Overview
See [`docs/assets/diagrams/06_database_erd.mmd`](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/assets/diagrams/06_database_erd.mmd) for the complete ER diagram. All tenant/case-scoped tables enforce `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY` for the non-owner `app_runtime` role.

## 2. Core Data Dictionary
| Table | Purpose | Key Integrity Constraints |
|---|---|---|
| `tenants` / `cases` / `memberships` | Multi-tenant case authority, scope, retention, and 5 RBAC roles (`owner`, `custodian`, `examiner`, `reviewer`, `auditor`). | Composite foreign keys `(tenant_id, case_id)`. |
| `evidence` | Original evidence metadata, quarantine/vault keys, `object_version`, `sha256`, `size_bytes`, `legal_hold`, `retain_until`, `status`. | `CHECK(status <> 'verified' OR (sha256 IS NOT NULL AND size_bytes IS NOT NULL AND object_version IS NOT NULL AND object_key IS NOT NULL))`. |
| `custody_events` | Immutable RFC 8785 JCS + SHA-256 hash-chained + Ed25519-signed custody ledger. | `PRIMARY KEY (evidence_id, seq)`; `trg_custody_events_append_only` blocks `UPDATE`/`DELETE`. |
| `custody_checkpoints` | Periodic signed ledger heads anchored externally. | Append-only trigger; references `external_ref`. |
| `custody_transfers` | Two-step offer/accept/reject custody transfer records. | `status IN ('offered','accepted','rejected','cancelled')`. |
| `evidence_holds` / `disposition_requests` | Legal hold history and dual-approval disposition records. | `CHECK` enforces distinct approver (`approved_by <> requested_by`) and `storage_confirmation`. |
| `runs` / `artefacts` / `events` | Append-only analysis provenance (`manifest`), extracted artefacts (`locator`, `payload`, `digest`), and timeline events (`original_time`, nullable `utc_time`, `uncertainty`). | Unique `(tenant_id, case_id, idempotency_key)` on `runs`. |
| `findings` / `finding_sources` / `reports` | Cited findings, independent peer review, and Ed25519-signed reports. | `CHECK(status <> 'approved' OR (reviewer IS NOT NULL AND reviewer <> author))`. |
| `entity_nodes` / `entity_edges` | Case-scoped entity graph edges citing supporting `artefact_id` and distinguishing `observed` vs `inferred`. | Foreign key `(tenant_id, case_id, artefact_id)`. |
| `outbox` / `idempotency_keys` | Transactional outbox for worker delivery and actor/case/operation idempotency replay/conflict (`409`). | Unique `(topic, idempotency_key)` and `(actor, case_id, operation, idempotency_key)`. |
| `audit_logs` / `ai_audit_logs` / `case_ai_policies` | Append-only operational and AI governance audit logs + per-case cloud AI approval gate. | Append-only triggers; zero raw evidence bytes stored in logs. |

## 3. Provenance Rules
- Original evidence bytes are stored strictly separately from derived artefacts.
- No cross-tenant deduplication that could leak file existence across tenants.
- Derived artefacts are append-only per run; re-running a method creates a new run rather than overwriting prior evidence.
