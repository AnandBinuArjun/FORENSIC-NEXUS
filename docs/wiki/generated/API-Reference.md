[Home](Home) &rsaquo; [Home](Home) &rsaquo; **API Reference**

# API Reference

> Authoritative REST API endpoints derived from contracts/openapi.json and live FastAPI routes.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Developers, Integrators |
| **Implementation Status** | Implemented |
| **Validation Level** | Contract & Integration Tested |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `4da7015` |

---

## Overview
All mutating endpoints require an `Idempotency-Key` header (`8–128` characters) and return RFC 9457 `application/problem+json` errors with `request_id`. Non-members of a case receive `404 Not Found` (preventing case UUID enumeration); insufficient roles within an authorised case receive `403 Forbidden`.
## Implemented REST Endpoints
| Method | Path | Summary | Auth / Role |
| :--- | :--- | :--- | :--- |
| `GET` | `/healthz` | Public liveness probe (no sensitive telemetry) | Public |
| `GET` | `/readyz` | Database readiness probe (`SELECT 1`) | Public |
| `GET` | `/api/v1/system/security-posture` | Truthful runtime security telemetry (DB engine, RLS/pg_class, vault, Ed25519 key ID, AI policy) | Authenticated Bearer JWT |
| `GET` | `/api/v1/methods` | Forensic Method Validation Register with real host status | Public / Member |
| `GET` | `/api/v1/cases/{case_id}/reports/{report_id}/export` | Export signed report (`json`, `markdown`, `html`, `pdf`, `docx`) | Case Member |
| `GET` | `/api/v1/cases/{case_id}/graph` | Case-scoped entity nodes and artefact-cited edges | Case Member |
| `GET` | `/api/v1/cases/{case_id}/ai/policy` | Inspect per-case AI governance policy | Case Member |
| `POST` | `/api/v1/cases/{case_id}/ai/policy` | Update per-case cloud AI policy (requires global flag too) | Case Owner |
| `POST` | `/api/v1/cases` | Create case | Bearer JWT (RBAC enforced) |
| `GET` | `/api/v1/cases` | List authorised cases | Bearer JWT (RBAC enforced) |
| `GET` | `/api/v1/cases/{case_id}` | Get case overview | Bearer JWT (RBAC enforced) |
| `POST` | `/api/v1/cases/{case_id}/memberships` | Grant case membership | Bearer JWT (RBAC enforced) |
| `GET` | `/api/v1/cases/{case_id}/memberships` | List case memberships | Bearer JWT (RBAC enforced) |
| `POST` | `/api/v1/cases/{case_id}/evidence` | Reserve evidence upload | Bearer JWT (RBAC enforced) |
| `GET` | `/api/v1/cases/{case_id}/evidence` | List case evidence | Bearer JWT (RBAC enforced) |
| `GET` | `/api/v1/cases/{case_id}/evidence/{evidence_id}` | Get evidence metadata | Bearer JWT (RBAC enforced) |
| `PUT` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/upload/{upload_session_id}` | Stream evidence bytes into quarantine vault | Bearer JWT (RBAC enforced) |
| `POST` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/finalize` | Verify uploaded object, apply WORM retention, and commit verified custody | Bearer JWT (RBAC enforced) |
| `GET` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/preview` | Read-only bounded hex/text preview of verified evidence | Bearer JWT (RBAC enforced) |
| `GET` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/custody` | Read custody ledger and checkpoints | Bearer JWT (RBAC enforced) |
| `POST` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/transfers` | Offer custody transfer | Bearer JWT (RBAC enforced) |
| `POST` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/transfers/{transfer_id}/accept` | Accept or reject offered custody transfer | Bearer JWT (RBAC enforced) |
| `POST` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/export-manifest` | Export signed offline-verifiable evidence manifest | Bearer JWT (RBAC enforced) |
| `POST` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/hold` | Place legal hold on evidence | Bearer JWT (RBAC enforced) |
| `POST` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/hold/release` | Request or approve dual-approval legal hold release | Bearer JWT (RBAC enforced) |
| `POST` | `/api/v1/cases/{case_id}/evidence/{evidence_id}/dispose` | Request or dual-approve evidence disposition (blocked by legal hold or active retention) | Bearer JWT (RBAC enforced) |
| `GET` | `/api/v1/cases/{case_id}/audit` | Read case audit history (custody/access/exports without raw evidence) | Bearer JWT (RBAC enforced) |
| `POST` | `/api/v1/cases/{case_id}/runs` | Queue allowlisted method (Phase 2) | Bearer JWT (RBAC enforced) |
| `GET` | `/api/v1/cases/{case_id}/runs/{run_id}` | Read job status (Phase 2) | Bearer JWT (RBAC enforced) |
| `GET` | `/api/v1/cases/{case_id}/events` | Query timeline (Phase 2) | Bearer JWT (RBAC enforced) |
| `POST` | `/api/v1/cases/{case_id}/findings` | Draft cited finding (Phase 2) | Bearer JWT (RBAC enforced) |
| `POST` | `/api/v1/cases/{case_id}/findings/{finding_id}/review` | Review finding (Phase 2) | Bearer JWT (RBAC enforced) |
| `POST` | `/api/v1/cases/{case_id}/reports` | Generate approved report (Phase 2) | Bearer JWT (RBAC enforced) |
| `POST` | `/api/v1/cases/{case_id}/ai/query` | Evidence-grounded draft (Phase 4) | Bearer JWT (RBAC enforced) |

## Canonical Contract Source

- OpenAPI 3.1 Specification: [`contracts/openapi.json`](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/contracts/openapi.json)
- Route Implementations: [`services/api/app/routes/`](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/tree/main/services/api/app/routes)
