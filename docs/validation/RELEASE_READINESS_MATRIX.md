# ForensicNexus — Release Readiness Matrix

**Date:** 2026-12-11  
**Current Classification:** **Alpha (`v0.1.0-alpha`)**  
**Independent Reviewer Status:** **Pending Independent Human Review**

| Gate | Requirement | Verification Method | Observed Result | Evidence Path | Remaining Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **RG-01** | Session Isolation & Async Cancellation | Code inspection + `AbortController` / session generation + live sign-out QA | **PASSED (Local)** | `apps/web/src/lib/workspace-context.tsx`, `scripts/documentation/verify_ui_zero_defects.py` | BFF HttpOnly cookie architecture remains an optional future production enhancement. |
| **RG-02** | Truthful Runtime Security Telemetry | `pytest tests/test_remediation_hardening.py` + live `/health` browser check | **PASSED** | `services/api/app/routes/health.py`, `apps/web/src/app/health/page.tsx` | PostgreSQL `pg_class` branch verified in CI PostgreSQL environment; SQLite branch verified locally. |
| **RG-03** | AI Evaluation Correctness & Gates | `pytest tests/test_remediation_hardening.py` | **PASSED (Unit)** / **BLOCKED (Live Local Ollama)** | `tools/eval_live_ollama.py`, `tests/test_remediation_hardening.py` | Local Ollama not installed on Windows host; 100-scenario external dataset evaluation requires dedicated GPU/CPU Linux host. |
| **RG-04** | Backend API, Crypto, Reports & Security | `python -m pytest -q` | **PASSED (`40 passed, 2 skipped`)** | `tests/` | 2 tests skipped locally (`POSTGRES_TEST_URL`, `MINIO_TEST_ENDPOINT` unset); executed in GitHub Actions `ci.yml`. |
| **RG-05** | Frontend Build, Responsive & Functional QA | `tsc --noEmit`, `next build`, `verify_ui_zero_defects.py` | **PASSED (Edge CDP)** | `docs/validation/UI_VALIDATION_REPORT.md` | Firefox and WebKit cross-browser Playwright runs pending multi-browser CI matrix. |
| **RG-06** | Accessibility (WCAG 2.2 AA Target) | Semantic HTML, non-colour-only `<StatusBadge>`, WCAG AAA claim removed, keyboard nav | **PARTIAL (Target)** | `apps/web/src/components/ui/Primitives.tsx`, `docs/ACCESSIBILITY.md` | Automated axe-core + manual screen-reader audit required before formal WCAG 2.2 AA attestation. |
| **RG-07** | External Forensic Accuracy & Memory Forensics | Method Register + lab fixtures | **PARTIAL / BLOCKED (Case 03)** | `docs/validation/FORENSIC_ENGINE_VALIDATION.md` | Volatility 3 (`Case 03`) and NIST CFReDS external known-answer datasets remain pending Linux lab execution. |
| **RG-08** | Full-Platform Deployment & Complete DR | CI PostgreSQL `pg_dump`/`psql` drill | **PARTIAL (DB-only DR in CI)** | `.github/workflows/ci.yml` | Full-platform restore (PostgreSQL + S3 Object Lock + KMS + OIDC + RPO/RTO) pending dedicated staging lab. |
| **RG-09** | Documentation & Asset Integrity | `python scripts/documentation/validate_assets.py` | **PASSED** | `docs/assets/screenshots/manifest.json` | — |
| **RG-10** | Independent Human Review | External security, forensic, legal & UAT sign-off | **PENDING** | `docs/audits/INDEPENDENT_REVIEW_PACK.md` | Cannot be self-certified by developer or AI agent. |
