# Architecture Decision Records (ADRs)

## ADR-001: Core Platform Stack and Language Boundaries
- **Status:** Accepted (Phase 0)
- **Context:** ForensicNexus requires strict type safety, cryptographic verification, async I/O for streaming large evidence files without buffering, and an accessible investigator UI.
- **Decision:**
  - **API (`services/api`):** Python 3.12 + FastAPI + Pydantic v2 + SQLAlchemy 2.x (async) + Alembic.
  - **Worker (`services/worker`):** Python 3.12 isolated worker consuming transactional outbox / AMQP jobs, invoking allowlisted forensic tools via `subprocess` argument arrays (never `shell=True`).
  - **Frontend (`apps/web`):** Next.js (App Router) + TypeScript (strict) + accessible CSS/components per `DESIGN.md`.
  - **Verifier (`tools/verify_manifest.py`):** Zero-service-dependency Python CLI using `cryptography` and RFC 8785 JCS.
- **Consequences:** Rapid development with strong typing (`mypy`/`pyright`, `tsc --strict`), single-language backend/worker sharing canonicalization and schema models, and clean separation of UI from vault/DB.

## ADR-002: PostgreSQL Membership-Aware Row-Level Security (RLS)
- **Status:** Accepted (Phase 0)
- **Context:** `PRD.md` (`FN-01`) and `SECURITY.md` require cross-case access to be denied even with a known UUID, enforced at the database layer as well as the API layer.
- **Decision:**
  - All tenant/case-scoped tables have `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY`.
  - The application connects as a non-superuser, non-table-owner role (`app_runtime`) that is never granted `BYPASSRLS`.
  - On every DB session/transaction, the API sets transaction-local session variables: `SET LOCAL app.current_subject = '...'` and `SET LOCAL app.current_tenant_id = '...'` (or service role `app.service_role = 'worker'` only for scoped outbox/job operations).
  - RLS policies check `EXISTS (SELECT 1 FROM memberships m WHERE m.case_id = ... AND m.tenant_id = ... AND m.subject = current_setting('app.current_subject', true))`.
- **Consequences:** Even if an API handler has a bug in a `WHERE` clause, PostgreSQL refuses to return or mutate rows for cases the authenticated subject is not a member of.

## ADR-003: Immutable Evidence Vault & Two-Phase Ingest
- **Status:** Accepted (Phase 0)
- **Context:** `PRD.md` (`FN-02`, `FN-09`) and `ARCHITECTURE.md` require streaming ingest without buffering 10GB+ files, independent server-side hash verification, and WORM retention before evidence becomes `verified`.
- **Decision:**
  - Evidence begins in `pending` state with a reserved `evidence_id` and `upload_session_id`.
  - Bytes stream to a quarantine prefix (`quarantine/{tenant_id}/{case_id}/{evidence_id}/{session_id}`) in an S3 Object Lock-capable store (MinIO in dev, S3/WORM in prod, or a local WORM-enforced filesystem vault adapter in restricted/offline test mode with read-only `0444` permissions and immutable metadata).
  - `POST /finalize` streams the quarantined object to compute SHA-256 and `size_bytes`, verifies against expected values (if provided), copies/promotes to immutable `vault/{tenant_id}/{case_id}/{evidence_id}/{version}` with Object Lock `COMPLIANCE` or `GOVERNANCE` retention (`retain_until`), records `object_version`, and atomically commits `status = 'verified'`, custody event `acquired` + `verified`, and outbox event in PostgreSQL.
  - Mismatches transition evidence to `quarantined` and record a custody alert; abandoned `pending` uploads older than the TTL are cleaned up by an upload reconciliation job.
- **Consequences:** No unverified or tampered bytes are ever exposed to examiners or parsers.

## ADR-004: Custody Ledger — RFC 8785 JCS, SHA-256 Chaining, Ed25519 & External Checkpoints
- **Status:** Accepted (Phase 0)
- **Context:** `CHAIN_OF_CUSTODY.md` requires tamper-evident, independently verifiable custody records that cannot be silently rewritten even by a privileged DB admin.
- **Decision:**
  - Every custody event payload is canonicalized using **RFC 8785 (JSON Canonicalization Scheme — JCS)**, hashed with SHA-256, and chained to `prev_hash` (`0` * 64 for `seq = 1`).
  - The `event_hash` is computed over `JCS({schema_version, tenant_id, case_id, evidence_id, seq, prev_hash, payload})`.
  - `event_hash` is signed with **Ed25519** using a managed signing key (`key_id`), storing `signature` and `key_id` in `custody_events`.
  - PostgreSQL triggers (`BEFORE UPDATE OR DELETE`) reject any modification or deletion of `custody_events`.
  - A transactional outbox triggers periodic **signed ledger checkpoints** (`custody_checkpoints`) written to an independent restricted append-only checkpoint store (separate S3 bucket/prefix with Object Lock or offline checkpoint log).
- **Consequences:** Offline manifest verification (`tools/verify_manifest.py`) can validate the entire chain, signatures, and checkpoints without trusting the live database.

## ADR-005: OIDC Identity, RBAC & Cross-Case 404 Masking
- **Status:** Accepted (Phase 0)
- **Context:** `SECURITY.md` and `API_CONTRACTS.md` require OIDC JWT validation, 5 distinct case roles, and non-enumeration of cross-case UUIDs.
- **Decision:**
  - Bearer JWTs are validated against OIDC `iss`, `aud`, `exp`, `nbf`, and JWKS signature (RS256/EdDSA/ES256).
  - Roles per case: `owner`, `custodian`, `examiner`, `reviewer`, `auditor`.
  - If a user is authenticated but not a member of `{case_id}`, the API returns **404 Not Found** (RFC 9457) rather than 403 to prevent case UUID enumeration. If the user is a member but lacks the required role for the action, the API returns **403 Forbidden**.
  - Production startup fails fast if `OIDC_ISSUER` or `OIDC_AUDIENCE` is unset (unless explicit `AUTH_MODE=dev_local_jwks` is enabled for local development/testing).
- **Consequences:** Prevents cross-tenant/cross-case existence leaks and enforces least privilege.

## ADR-006: Transactional Outbox & Idempotent Isolated Workers
- **Status:** Accepted (Phase 0)
- **Context:** `ARCHITECTURE.md` requires reliable async processing without dual-write inconsistencies and at-least-once delivery with idempotency.
- **Decision:**
  - State-changing API transactions write an `outbox` row in the same PostgreSQL transaction.
  - A dedicated outbox relay / worker polls `outbox WHERE published_at IS NULL FOR UPDATE SKIP LOCKED`, dispatches to RabbitMQ (or local async queue in dev), and marks `published_at`.
  - Workers enforce `idempotency_key` uniqueness, run in non-root, read-only rootfs, no-network containers (`--network=none`, `--read-only`, `--cap-drop=ALL`, CPU/RAM/PIDs limits), and never mount original evidence writable.
- **Consequences:** Eliminates lost jobs on crash and prevents duplicate processing side effects.

## ADR-007: Local-First Hybrid AI Isolation (Deferred to Phase 4)
- **Status:** Accepted (Phase 0)
- **Context:** `AI_GOVERNANCE.md` prohibits external AI by default and forbids AI write/execute/approval permissions.
- **Decision:** `AI_MODE=local` and `CLOUD_AI_ENABLED=false` are enforced by default. AI endpoints remain disabled/unimplemented until Phase 1–3 citation, case isolation, and redaction foundations are verified.
- **Consequences:** Zero risk of premature evidence exfiltration or ungrounded AI claims in Phase 1.

## ADR-008: Dark Graphite Investigator UI with Real API Data
- **Status:** Accepted (Phase 0)
- **Context:** `DESIGN.md` requires WCAG 2.2 AA accessibility, no raw HTML rendering from artefacts, and zero hardcoded/mock investigation metrics.
- **Decision:** Next.js UI uses dark graphite palette (`#0f1115` background, `#161a20` surface, `#22d3ee` cyan accent, `#f59e0b` amber warning, `#ef4444` red failure) paired with explicit text/icon badges. All screens render live API responses, explicit loading/empty/error states, and safe `<pre>`/`<code>` text rendering for artefact previews.
- **Consequences:** Investigators never mistake placeholder UI for real forensic output.

## ADR-009: Read-Only Forensic Engine Validation Image
- **Status:** Accepted (Validation workflow)
- **Context:** The forensic validation workflow must inventory pinned engine binaries and execute a synthetic Case 02 investigation without granting network access or writable access to the image filesystem.
- **Decision:** The validation image installs only the pinned API runtime packages needed by the synthetic integration script alongside worker and forensic-engine dependencies. It sets `HOME=/tmp`; validation containers use `--network=none`, `--read-only`, and a disposable `/tmp` tmpfs for Volatility's cache.
- **Consequences:** Engine initialization can use ephemeral cache files without weakening the read-only root filesystem or allowing network access. The temporary cache is discarded when the validation container exits.

## ADR-010: Patch Web Runtime Packages Before Vulnerability Gating
- **Status:** Accepted (Release workflow)
- **Context:** The release Trivy gate reported a blocking CRITICAL vulnerability in the built web image.
- **Decision:** Upgrade Alpine packages in the final web runtime stage before scanning. Keep Trivy report generation non-blocking at the action level, then enforce the repository's fail-closed vulnerability policy with `tools/verify_release.py`; always retain the scan reports for diagnosis.
- **Consequences:** Image OS fixes are applied before the security gate without weakening the blocking vulnerability policy, and a failed gate leaves its evidence available for investigation.
