# ForensicNexus — Independent Review Package

**Date:** 2026-12-11  
**Target Release:** `v0.1.0-alpha` (Reference commit `0da47ce4`)  
**Overall Review Status:** **PENDING INDEPENDENT REVIEW** (Never self-certified)

---

## 1. Security Reviewer Sign-Off
**Scope:** `services/api/app/auth.py`, `services/api/app/crypto.py`, `services/api/app/routes/health.py` (`GET /api/v1/system/security-posture`), `database/migrations/001`–`003`, `apps/web/src/lib/workspace-context.tsx`, `apps/web/next.config.ts`.
- [ ] Verify OIDC JWT validation, `404` non-member masking, and PostgreSQL 16 `FORCE ROW LEVEL SECURITY` (`app_runtime` has `NOBYPASSRLS`).
- [ ] Verify `GET /api/v1/system/security-posture` never leaks secrets/private keys and honestly reports SQLite RLS as `UNAVAILABLE`.
- [ ] Verify session isolation (`AbortController`, `sessionGenRef`, 401 auto-sign-out, `pageshow` bfcache guard) and assess BFF HttpOnly cookie roadmap for production.
- [ ] Verify `--network=none --read-only` parser sandbox and S3 Object Lock Compliance Mode deletion blocking.

**Reviewer Name / Date / Outcome:** `[Pending External Security Reviewer]`

---

## 2. Digital Forensic Investigator Sign-Off
**Scope:** `FORENSIC_METHODOLOGY.md`, `services/worker/adapters/`, `tools/verify_manifest.py`, `tools/verify_report.py`, `docs/case-studies/`.
- [ ] Verify read-only original evidence handling and SHA-256 verification before analysis.
- [ ] Verify timestamp normalisation preserves verbatim `original_time` and never silently assumes UTC when timezone is absent.
- [ ] Verify separation of duties on findings (`reviewer != author`) and offline Ed25519 verification of exported reports (`JSON`, `Markdown`, `HTML`, `PDF`, `DOCX`).
- [ ] Verify `unvalidated`/`blocked` engines (including Volatility 3 Case 03) are honestly disclosed and never misrepresented.

**Reviewer Name / Date / Outcome:** `[Pending Independent DFIR Examiner]`

---

## 3. Data Protection & Legal Reviewer Sign-Off
**Scope:** `PRIVACY.md`, `docs/DATA_PROTECTION_AND_RETENTION.md`, `AI_GOVERNANCE.md`, `services/api/app/routes/ai.py`.
- [ ] Verify retention schedules, legal holds, and dual-owner disposition controls (`requested_by != approved_by`).
- [ ] Verify zero outbound telemetry by default and `CLOUD_AI_ENABLED=false` with per-case lawful basis gating.
- [ ] Verify PII/secret redaction preview and non-accreditation / non-admissibility disclaimers.

**Reviewer Name / Date / Outcome:** `[Pending Data Protection / Legal Reviewer]`

---

## 4. User Acceptance (UAT) Reviewer Sign-Off
**Scope:** `docs/INVESTIGATOR_UAT_PROTOCOL.md`, `apps/web` (`Command Centre`, `Investigation Canvas`, `Forensic Studios`, `System Health`, `Custody Ledger`, `Report Studio`, `Nexus Copilot`).
- [ ] Complete end-to-end investigator workflow on desktop and responsive viewports.
- [ ] Verify keyboard-only navigation, status badge legibility (non-colour-only), and clear error/empty states.

**Reviewer Name / Date / Outcome:** `[Pending Independent UAT Reviewer]`
