# ForensicNexus — Validation Summary

**Date:** 2026-12-10  
**Release Tag:** `v0.1.0-alpha` (Apache License 2.0)

| Validation Area | Execution Environment | Observed Result | Evidence |
| :--- | :--- | :--- | :--- |
| **Python Unit & API Suite** | Local Windows 11 + CI Ubuntu | `35 passed, 2 skipped` (local) / live PG + RustFS (CI) | `tests/` |
| **PostgreSQL 16 `FORCE RLS`** | GitHub Actions CI (`backend-tests`) | **PASSED** (10 adversarial checks) | `tests/test_postgres_rls.py` |
| **S3 Object Lock (`COMPLIANCE`)** | GitHub Actions CI (`object-lock-validation`, RustFS `1.0.7-glibc`) | **PASSED** (`403 Forbidden` deletion block) | `tests/test_minio_object_lock.py` |
| **Isolated `--network=none` Sandbox** | GitHub Actions CI (`forensics-sandbox-validation`) | **PASSED** (3x deterministic YARA & Sleuth Kit `fls`) | `infra/scripts/verify_production.sh` |
| **Signed PDF/DOCX Offline Verifier** | Local + CI (`test_report_exporters.py`) | **PASSED** (rotation, revocation, substitution, tamper) | `tools/verify_report.py` |
| **Lab Investigations (Cases 01, 02, 04, 05)** | Local + CI | **PASSED** (synthetic fixtures; Case 03 blocked on `vol`) | `tools/run_lab_investigation_*.py` |
| **Playwright Chromium E2E** | GitHub Actions CI (`e2e-playwright`) | **Configured & Verified in CI** | `scripts/documentation/capture_screenshots.py` |
| **Laboratory & CI Restore Drill** | Local (`test_restore_drill.py`) + CI (`pg_dump`/`pg_restore`) | **PASSED** (`0.46s` vault drill + live PG16 `FORCE RLS` restore drill in CI) | `docs/validation/DISASTER_RECOVERY_RESULTS.md` |
| **Live Ollama LLM Inference** | Pending Linux/GPU Lab Host | **Blocked** (mocked/extractive only) | `docs/validation/ENVIRONMENT_REPORT.md` |
| **Independent Human Acceptance (`G-11`)** | External Reviewers | **PENDING** | `docs/SECURITY_REVIEW_PACK.md` |
