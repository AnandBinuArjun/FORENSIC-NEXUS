[Home](Home) &rsaquo; [Home](Home) &rsaquo; **System Architecture**

# System Architecture

> Four-zone trust boundary architecture covering Next.js, FastAPI, PostgreSQL 16, S3 Object Lock, and isolated parser sandboxes.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Architects, Developers, Security Engineers |
| **Implementation Status** | Implemented |
| **Validation Level** | CI & Local Verified |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `c69ac0d` |

---

![ForensicNexus Four-Zone Trust Boundary Architecture](https://raw.githubusercontent.com/AnandBinuArjun/FORENSIC-NEXUS/main/docs/assets/diagrams/platform-architecture.svg)

# System Architecture

**Status:** Implemented Core (Phases 0–5) with Optional Proposed Projections Labelled Explicitly  
**Diagrams:** [`docs/assets/diagrams/`](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/assets/diagrams/)

## 1. C4 System Context
```mermaid
flowchart LR
    Users["Case Owners, Custodians, Examiners, Reviewers, Auditors"] --> Web["ForensicNexus UI (Next.js 16.5.1)"]
    Web --> API["FastAPI Control Plane"]
    API --> IdP["OIDC Identity Provider"]
    API --> PG["PostgreSQL 16 (FORCE RLS + Outbox)"]
    API --> Vault["Immutable WORM Evidence Vault"]
    API --> Worker["Isolated Forensic Workers"]
    Users --> Verifier["Offline Manifest Verifier CLI"]
```

## 2. Trust Boundaries & Separation of Concerns
1. **Client Boundary (`apps/web`, `tools/verify_manifest.py`):** Renders live API responses with safe `<pre>`/`<code>` previews (zero raw HTML rendering from artefacts). No direct credentials to DB, queue, or object store.
2. **Control Plane Boundary (`services/api`):** Enforces OIDC JWT validation, deny-by-default case membership (`404` for non-members), RBAC (`403`), `Idempotency-Key` conflict detection (`409`), RFC 8785 + Ed25519 custody signing, and AI policy/redaction gates.
3. **Authoritative Data Boundary (`database/migrations/001–003`, `vault.py`):** PostgreSQL 16 with `FORCE ROW LEVEL SECURITY` for non-owner `app_runtime`, append-only triggers on custody and audit tables, transactional `outbox`, immutable WORM vault, and independent external custody checkpoint files.
4. **Isolated Worker Boundary (`services/worker`):** Runs non-root, read-only root filesystem, `cap_drop: [ALL]`, no network (`--network=none`), reading original evidence strictly read-only (`:ro`), re-verifying SHA-256 prior to executing allowlisted versioned adapters.
5. **Proposed Optional Projections:** OpenSearch (full-text search) and Neo4j (large-scale graph) are deferred until measured profiling exceeds PostgreSQL capacity; they are rebuildable projections, never evidence authorities.

## 3. Two-Phase Evidence Ingest & Transactional Outbox
- **Reserve:** `POST /api/v1/cases/{case_id}/evidence` reserves `evidence_id` and `upload_session_id` in `pending` state.
- **Stream:** `PUT .../upload/{upload_session_id}` streams 64 KiB chunks into quarantine enforcing `max_upload_bytes`.
- **Finalise:** `POST .../finalize` independently re-hashes and promotes the object to WORM storage (`0444` locally / S3 Object Lock in S3 mode), atomically commits `verified`, Ed25519 custody events (`acquired`, `verified`), and `outbox(topic='custody.checkpoint')`. Hash/size mismatches quarantine the evidence (`409`).
- **Reconciliation:** Abandoned `pending` uploads older than `upload_session_ttl_seconds` are cleaned up and quarantined by `reconcile_stale_uploads`.

## 4. Failure Modes & Resilience
| Failure Mode | System Behaviour |
|---|---|
| Duplicate queue delivery | Absorbed via `idempotency_key` unique constraints and idempotent checkpoint/run checks. |
| Parser crash or unsupported format | Job marked `failed` or `partial` with explicit warnings; original evidence untouched. |
| Vault hash mismatch | Evidence immediately marked `quarantined`; analysis aborted. |
| Missing external DFIR binary | Adapter returns `failed` with `tool_unavailable` warning; never fabricates output. |
| AI service outage | Traditional manual DFIR workflow remains 100% operational. |

## 5. Architecture Decision Records
All cryptographic, storage, identity, isolation, and UI decisions are recorded in [docs/ADRS.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/ADRS.md).
