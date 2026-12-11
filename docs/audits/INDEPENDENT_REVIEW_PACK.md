# ForensicNexus — Independent Review Package

**Date:** 2026-12-11  
**Target Release:** `v0.1.0-alpha`  
**Status:** **Awaiting Independent Human Sign-Off** (Never self-certified)

## Mandatory Human Review Gates (`AGENTS.md` §4)
Before promoting ForensicNexus beyond Alpha or deploying in any non-laboratory environment, qualified independent reviewers must inspect and sign off on:

1. **Cryptographic Custody & Report Signing:**
   - Scope: `services/api/app/crypto.py`, `services/api/app/custody.py`, `services/api/app/signing.py`, `tools/verify_manifest.py`, `tools/verify_report.py`.
   - Verify RFC 8785 JCS canonicalisation, SHA-256 chain continuity, Ed25519 signature verification, external checkpointing, and key rotation/revocation procedures.
2. **PostgreSQL `FORCE ROW LEVEL SECURITY` & Tenant Isolation:**
   - Scope: `database/migrations/001_core.sql`–`003_phases_2_to_5.sql`, `services/api/app/auth.py`, `services/api/app/db.py`, `tests/test_postgres_rls.py`.
   - Verify `app_runtime` has `NOBYPASSRLS`, transaction-local tenant/subject GUCs, and `404` non-member masking.
3. **Authentication, Session Isolation & Security Telemetry:**
   - Scope: `apps/web/src/lib/workspace-context.tsx`, `services/api/app/routes/health.py` (`GET /api/v1/system/security-posture`), `apps/web/next.config.ts`.
   - Evaluate whether production deployments should migrate from `sessionStorage` OIDC Bearer tokens to a BFF (`Secure`, `HttpOnly`, `SameSite` cookies + CSRF protection).
4. **Evidence Immutability, Retention & Dual-Approval Disposition:**
   - Scope: `services/api/app/vault.py`, `services/api/app/routes/evidence.py`, `services/api/app/routes/custody.py`, `tests/test_minio_object_lock.py`.
   - Confirm `LocalDevVault` is strictly prohibited in production (`config.py` fail-fast check) and S3 Object Lock Compliance Mode blocks deletion.
5. **AI Governance & External Egress Controls:**
   - Scope: `services/api/app/routes/ai.py`, `tools/eval_live_ollama.py`, `AI_GOVERNANCE.md`.
   - Confirm `CLOUD_AI_ENABLED=false` default, case-scoped `bounded_source_ids`, prompt-injection detection, PII redaction, and zero write/approval permissions.
6. **Forensic Methodology & Investigator UAT:**
   - Scope: `FORENSIC_METHODOLOGY.md`, `docs/INVESTIGATOR_UAT_PROTOCOL.md`, `docs/METHOD_REGISTER.md`.
   - Confirm honest disclosure of `unvalidated`/`blocked` engines (including Volatility 3 Case 03) and non-accreditation disclaimers.
