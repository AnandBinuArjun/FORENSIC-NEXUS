# ForensicNexus Milestone Backlog

## Phase 0: Governance, Architecture & Contracts (Current)
- [x] Inspect repository and host environment (`docs/GAP_INVENTORY.md`)
- [x] Produce Architecture Decision Records (`docs/ADRS.md`)
- [x] Produce DFIR Threat Model (`docs/THREAT_MODEL.md`)
- [x] Produce Dependency & Licence Matrix (`docs/DEPENDENCY_LICENCE_MATRIX.md`)
- [x] Produce Milestone Backlog (`docs/MILESTONE_BACKLOG.md`)
- [x] Produce Test Traceability Matrix (`docs/TEST_TRACEABILITY.md`)
- [ ] Expand PostgreSQL migrations (`database/migrations/001_core.sql`, `002_rls_and_custody.sql`)
- [ ] Expand `contracts/openapi.json` into full typed schemas

**Phase 0 Gate:** All specification gaps inventoried, ADRs documented, threat model complete, SQL migrations and OpenAPI contracts fully typed.

## Phase 1: Core Vertical Slice — Identity, Cases, Vault, Custody, Worker, UI (Current)
- [ ] **P1-01:** Typed FastAPI core (`services/api`) with RFC 9457 error handling, `X-Request-ID`, structured JSON logging (no secrets/evidence content).
- [ ] **P1-02:** OIDC JWT authentication + local dev/test JWKS provider, deny-by-default case membership, 5 RBAC roles, cross-case 404 masking.
- [ ] **P1-03:** Idempotency middleware/service (`Idempotency-Key` scoped to actor/case/operation, `409` on payload mismatch).
- [ ] **P1-04:** Case & Membership endpoints (`POST/GET /cases`, `GET /cases/{id}`, `POST/GET /cases/{id}/memberships`).
- [ ] **P1-05:** Immutable Object Vault Gateway (S3 Object Lock + local WORM-enforced dev/test adapter) with streaming SHA-256 + byte count.
- [ ] **P1-06:** Two-phase Evidence Ingest (`POST /evidence` reserve -> upload -> `POST /finalize` verify & lock) + upload reconciliation for stale sessions.
- [ ] **P1-07:** Signed Custody Ledger: RFC 8785 JCS, SHA-256 hash chain, Ed25519 signing, per-evidence lock, transfer offer/accept, export signed manifest.
- [ ] **P1-08:** Legal Hold & Dual-Approval Disposition (`POST /hold`, `POST /hold/release`, `POST /dispose`).
- [ ] **P1-09:** Transactional Outbox + Isolated Worker (`services/worker`) for verification, external custody checkpoints, and upload reconciliation.
- [ ] **P1-10:** Independent Offline Manifest Verifier (`tools/verify_manifest.py`).
- [ ] **P1-11:** Next.js Investigator UI (`apps/web`) per `DESIGN.md` (Case list, Case overview, Ingest wizard, Evidence explorer, Custody ledger, Hold/Membership admin).
- [ ] **P1-12:** Reproducible Docker Compose (`infra/docker-compose.yml`), backup/restore script, and `docs/RECOVERY_PROCEDURE.md`.
- [ ] **P1-13:** Automated unit, security, negative, and API integration tests; update `docs/METHOD_REGISTER.md` and `docs/TEST_TRACEABILITY.md`.

**Phase 1 Release Gate:** Integrity, RLS/access-control, idempotency, custody chain, independent verifier, and UI build tests pass; blockers documented honestly.

## Phase 2: Core Forensics — EVTX, Disk, Memory, Timeline, Findings, Reports (Deferred)
- [ ] EVTX parser adapter + ground-truth fixtures + method validation
- [ ] Disk (Sleuth Kit / libewf) & Memory (Volatility 3) isolated adapters
- [ ] Timeline normalization (UTC + original + uncertainty)
- [ ] Cited Findings & Dual-Reviewer approval + Signed Report builder

## Phase 3: Expanded Forensics — Linux/macOS, Network, Static Malware, Cloud (Deferred)
- [ ] Dissect, Plaso, Zeek/TShark, YARA/capa isolated adapters
- [ ] Read-only cloud audit log connectors (AWS/Azure/GCP)

## Phase 4: Graph, CTI & Local-First AI (Deferred)
- [ ] Entity graph projection with accessible table alternative
- [ ] Local Ollama AI gateway with case isolation, citation verification, redaction preview, and adversarial evals

## Phase 5: Mobile/OT Imports, Air-Gap & Operational Hardening (Deferred)
- [ ] Authorised mobile backup & OT/IoT log importers
- [ ] Air-gapped bundle mirror, SBOM, signed release workflow, and full restore drill
