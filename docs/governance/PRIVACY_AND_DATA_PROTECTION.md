# Privacy, Retention & Data Protection Policy

**Status:** Architectural Policy & Governance Controls (`v0.1.0-alpha` — DPO Review Pending under `G-11`)  
**Standards Reference:** Design alignment targets include GDPR (EU 2016/679), UK GDPR, ISO/IEC 27001, and NIST SP 800-86. ForensicNexus does **not** claim formal regulatory certification or automatic legal admissibility.

## 1. Lawful Basis & Investigation Authority

- Every investigation created via `POST /api/v1/cases` requires an explicit `authority` reference (e.g. corporate incident-response mandate, warrant, or legal-counsel authorisation) and `scope` boundary.
- Every evidence item registered via `POST /api/v1/cases/{case_id}/evidence` records `acquisition_authority`, `acquisition_tool`, and `source_identifier` in immutable metadata.

## 2. Data Minimisation & Purpose Limitation

- **Tenant & Case Isolation:** PostgreSQL `FORCE ROW LEVEL SECURITY` (`database/migrations/`) and server-side membership checks (`services/api/app/auth.py`) prevent cross-tenant and cross-case data access. Non-members receive `404 Not Found` to prevent case existence disclosure.
- **Role-Based Raw Evidence Restriction:** Case `auditor` roles are permitted to inspect custody chains and audit logs but are blocked (`403 Forbidden`) from downloading or previewing raw evidence payloads (`/preview`).
- **AI Redaction & Egress Control:** External cloud AI is disabled by default (`CLOUD_AI_ENABLED=false`) and all AI inference is disabled by default in production (`AI_ENABLED_IN_PRODUCTION=false`). When enabled in approved environments, `services/api/app/routes/ai.py` applies deterministic PII/secret redaction (`redact_text`) for emails, IPv4 addresses, and bearer/AWS credentials before prompt construction.

## 3. Retention Schedules & Legal Holds

- Each case defines `retention_days` (default `365` days, configurable `1`–`36500` days) propagated to S3 Object Lock `COMPLIANCE` retention dates on evidence promotion.
- Authorised `owner` or `custodian` roles may place a legal hold (`POST /api/v1/cases/{case_id}/evidence/{evidence_id}/hold`), which sets `legal_hold=true` in the database and applies S3 Object Lock Legal Hold where backed by S3-compatible WORM storage.
- **Deletion vs Legal-Hold Conflict:** When a data-subject erasure request (e.g. GDPR Article 17) conflicts with an active legal hold or statutory evidentiary preservation obligation (GDPR Article 17(3)(e) — establishment, exercise, or defence of legal claims), ForensicNexus **enforces preservation** and refuses deletion. Operators MUST escalate the conflict to the Data Protection Officer (DPO) and Legal Counsel; automated bypass of legal holds or WORM retention is prohibited by design.

## 4. Logging & Secret Hygiene

- Application logs and security posture telemetry (`GET /api/v1/system/security-posture`) are sanitised to omit credentials, private signing keys, JWT tokens, and raw evidence contents.
- Every security-relevant action (case access, role changes, evidence legal holds, finding reviews, AI policy denials) writes an append-only record to `audit_logs` or `ai_audit_logs`.

## 5. Pending Independent DPO Review

Before production processing of personal data, an independent Data Protection Officer must complete a Data Protection Impact Assessment (DPIA) and sign off on `docs/audits/INDEPENDENT_REVIEW_PACK.md` (`G-11`).
