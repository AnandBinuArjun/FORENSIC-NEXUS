# API Contracts & Reference

**Status:** Implemented & Typed in [`contracts/openapi.json`](contracts/openapi.json) (`OpenAPI 3.1.0`) and `services/api/app/routes/`

## 1. Conventions
- **Base Path:** `/api/v1` (plus `/healthz`, `/readyz`, and dev-only `/.well-known/jwks.json`).
- **Authentication:** `Authorization: Bearer <OIDC JWT>` (`RS256`, `ES256`, or `EdDSA`).
- **Errors:** RFC 9457 `application/problem+json` including `type`, `title`, `status`, `detail`, `instance`, and `request_id` (`X-Request-ID` header echoed on all responses).
- **Idempotency:** State-changing mutations require `Idempotency-Key` (8–128 chars) scoped to `(actor, case_id, operation, idempotency_key)`. Exact replay returns the cached response; payload mismatch returns `409 Conflict`.
- **Cross-Case Masking:** Non-members receive `404 Not Found` (never `403`) to prevent case UUID enumeration.

## 2. Implemented Endpoint Inventory
| Method | Route | Purpose | Required Role |
|---|---|---|---|
| `GET` | `/healthz`, `/readyz` | Liveness & DB readiness probes | Public |
| `GET` | `/api/v1/methods` | Forensic method validation register | Public |
| `POST` / `GET` | `/api/v1/cases` | Create case / list authorised cases | Authenticated / Member |
| `GET` | `/api/v1/cases/{case_id}` | Case overview | Member |
| `POST` / `GET` | `/api/v1/cases/{case_id}/memberships` | Grant / list case roles | Owner / Member |
| `GET` | `/api/v1/cases/{case_id}/audit` | Case audit log (no raw evidence) | Auditor, Owner |
| `POST` / `GET` | `/api/v1/cases/{case_id}/evidence` | Reserve upload / list evidence | Custodian, Owner / Member |
| `PUT` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/upload/{session_id}` | Stream bytes to quarantine | Custodian, Owner |
| `POST` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/finalize` | Verify SHA-256, lock WORM, commit custody | Custodian, Owner |
| `GET` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/preview` | Read-only bounded hex/ASCII slice (`<=4096` bytes) | Owner, Custodian, Examiner, Reviewer |
| `GET` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/custody` | Read custody chain, checkpoints, live verification | Member |
| `POST` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/transfers` | Offer custody transfer | Custodian, Owner |
| `POST` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/transfers/{transfer_id}/accept` | Accept or reject transfer | Designated Recipient |
| `POST` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/export-manifest` | Export offline-verifiable signed manifest | Member |
| `POST` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/hold` | Place legal hold | Owner |
| `POST` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/hold/release` | Dual-approval legal hold release | Owner (2 distinct) |
| `POST` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/dispose` | Dual-approval disposition (blocked by hold/retention) | Owner (2 distinct) |
| `POST` / `GET` | `/api/v1/cases/{case_id}/runs` | Queue allowlisted method / list runs | Examiner, Owner / Member |
| `GET` | `/api/v1/cases/{case_id}/runs/{run_id}` | Inspect job status & provenance manifest | Member |
| `GET` | `/api/v1/cases/{case_id}/artefacts` | List extracted artefacts (`limit <= 500`) | Member |
| `GET` | `/api/v1/cases/{case_id}/events` | Query timeline (`event_type`, `limit <= 500`) | Member |
| `POST` / `GET` | `/api/v1/cases/{case_id}/findings` | Draft cited finding / list findings | Examiner, Owner / Member |
| `POST` | `/api/v1/cases/{case_id}/findings/{finding_id}/review` | Independent peer review (`reviewer != author`) | Reviewer, Owner |
| `POST` / `GET` | `/api/v1/cases/{case_id}/reports` | Generate Ed25519-signed report / list reports | Owner / Member |
| `GET` | `/api/v1/cases/{case_id}/graph` | Case-scoped entity nodes & provenance edges | Member |
| `GET` / `POST` | `/api/v1/cases/{case_id}/ai/policy` | Read / update per-case cloud AI approval | Member / Owner |
| `POST` | `/api/v1/cases/{case_id}/ai/query` | Local-first grounded AI draft synthesis | Examiner, Owner |
