# Product Requirements Document (PRD)

**Status:** Active Specification (Phases 0–5 Core Implemented; Live Infrastructure & External Binary Validation Pending)  
**Language:** British English

## 1. Executive Summary
ForensicNexus is a free, open-source Digital Forensics and Incident Response (DFIR) platform engineered for authorised corporate investigations, incident response teams, and academic DFIR research. It enforces cryptographic evidence integrity, deny-by-default multi-tenant case isolation, reproducible artefact provenance, independent peer review, and local-first hybrid AI governance.

## 2. Product Vision & Boundaries
**Vision:** *Evidence Before Intelligence. Verification Before Conclusion.*  
**Explicit Non-Goals:** No covert collection, no unauthorised device unlocking, no automated attribution or legal conclusions, and no autonomous remediation. Imported evidence is supported first; live acquisition requires written scope and explicit operator approval.

## 3. Target Personas & Roles
| Role | Responsibilities | Permissions |
|---|---|---|
| **Owner** | Records written authority, scope, retention, and team memberships; approves reports, legal holds, and dual-approved disposition. | Full case governance; cannot self-approve own findings or single-handedly dispose evidence. |
| **Custodian** | Reserves uploads, streams evidence into quarantine, verifies digests, and manages custody transfers. | Evidence ingest, finalise, transfer offer/accept. |
| **Examiner** | Queues allowlisted forensic methods, inspects read-only previews and timelines, drafts cited findings, and queries local AI. | Read-only vault access; no deletion or finding approval. |
| **Reviewer** | Independently reviews findings authored by another examiner (`reviewer != author`). | Approve/reject findings; read-only evidence & custody access. |
| **Auditor** | Reviews custody chains, checkpoints, and audit trails without accessing raw evidence bytes by default. | Custody & audit read; blocked from raw `/preview`. |

## 4. Functional Requirements & Traceability
| ID | Requirement | Acceptance Criteria | Verification Status |
|---|---|---|---|
| **FN-01** | Case & membership isolation | Cross-case access denied (`404`) even with known UUID; PostgreSQL `FORCE RLS` enforced. | API & SQL static verified; live PG RLS in CI. |
| **FN-02** | Evidence ingest | Streaming SHA-256, byte count, and immutable WORM version verified before `verified` state. | Verified (`tests/test_api_phase1.py`). |
| **FN-03** | Chain of custody | RFC 8785 JCS + SHA-256 chain + Ed25519 signature + external checkpoints + offline verifier. | Verified (`tests/test_crypto_and_verifier.py`). |
| **FN-04** | Isolated processing | Version-pinned allowlisted offline workers; repeatable outputs; failed jobs visible (`tool_unavailable`). | Verified for pure-Python adapters; external binaries pending. |
| **FN-05** | Timeline normalisation | Original timestamp, nullable UTC, missing-timezone uncertainty, and artefact locator preserved. | Verified (`tests/test_phases_2_to_5.py`). |
| **FN-06** | Cited findings | Every factual assertion linked to verified case artefacts; `reviewer != author` enforced. | Verified (`tests/test_phases_2_to_5.py`). |
| **FN-07** | Signed reports | Ed25519-signed report manifest citing only independently approved findings, methods, and limitations. | Verified (`tests/test_phases_2_to_5.py`). |
| **FN-08** | Local-first AI | `AI_MODE=local`, `CLOUD_AI_ENABLED=false` by default; citation check, redaction, prompt-injection defence. | Verified (`tests/test_phases_2_to_5.py`). |
| **FN-09** | Retention & holds | Legal hold blocks disposition (`409`); dual approval and retention expiry required. | Verified (`tests/test_api_phase1.py`). |
| **FN-10** | Restore verification | Restore drill verifies object versions, SHA-256 hashes, and custody checkpoints. | Local drill verified (`tests/test_restore_drill.py`); live PG+MinIO pending. |

## 5. Non-Functional Targets & Constraints
- **Streaming Ingest:** 10 GiB target without buffering full files in RAM (64 KiB chunk streaming implemented; benchmark pending reference host).
- **Accessibility:** WCAG 2.2 AA target (semantic tables, keyboard focus rings, status badges never relying on colour alone, reduced motion).
- **Privacy:** Zero telemetry by default.
- **Compliance Disclaimer:** Alignment with ISO/IEC 27037/27041/27042/27043, ISO/IEC 17025, NIST SP 800-86, and UK FSR Code is a design target, not accreditation.

## 6. Related Documentation
- [ARCHITECTURE.md](ARCHITECTURE.md) &middot; [SECURITY.md](SECURITY.md) &middot; [docs/TEST_TRACEABILITY.md](docs/TEST_TRACEABILITY.md) &middot; [ROADMAP.md](ROADMAP.md)
