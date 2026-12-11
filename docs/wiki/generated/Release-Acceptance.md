[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Release Acceptance Criteria (G-01 – G-18)**

# Release Acceptance Criteria (G-01 – G-18)

> Authoritative release gate assessment synchronised with docs/validation/validation-register.json.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Maintainers, Independent Reviewers |
| **Implementation Status** | v0.1.0-alpha |
| **Validation Level** | Tracked in validation-register.json |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `3d7220a` |

---

# v0.1.0-alpha Release Acceptance Criteria & Production Gate Assessment (G-01 – G-24)

**Date:** 2026-12-11  
**Reference Commit:** `0085a496db702babf12c5b4505675511ce7e68cd`  
**Single Source of Truth:** `docs/validation/validation-register.json`  
**Current Classification:** **`v0.1.0-alpha` — Not Production-Ready**

| Gate | Requirement | Status | Verification Evidence | Independent Review |
| :--- | :--- | :--- | :--- | :--- |
| **G-01** | PostgreSQL 16 `FORCE RLS` & 10 adversarial checks | **PASSED** | CI Run `48831911677` (`test_postgres_rls.py`; skipped locally on Windows) | PENDING INDEPENDENT REVIEW |
| **G-02** | S3 Object Lock `COMPLIANCE` + `403` deletion block | **PASSED** | CI Run `48831911677` on RustFS `1.0.7-glibc` (AWS S3/MinIO pending) | PENDING INDEPENDENT REVIEW |
| **G-03** | `--network=none --read-only` sandbox + 3× YARA/Sleuth Kit | **PASSED** | CI Run `48831911677` (`infra/scripts/verify_production.sh`) | PENDING INDEPENDENT REVIEW |
| **G-04** | Bounded-memory 1 GiB streaming ingest | **PASSED** | `1.01 MiB` peak Python heap on `1,024 MiB` (`tools/benchmark_ingest.py`) | Automated |
| **G-05** | Signed JSON/Markdown/HTML/PDF/DOCX exports + offline verifier | **PASSED** | `tests/test_report_exporters.py`, `tools/verify_report.py` | PENDING INDEPENDENT REVIEW |
| **G-06** | Frontend functional, responsive & security-header validation | **PASSED** | `Next.js 16.5.1`, CI `e2e-playwright` + Edge CDP 8-viewport QA | Automated |
| **G-07** | Documentation QA, OpenAPI 3.1 & screenshot SHA-256 manifest | **PASSED** | `scripts/documentation/validate_assets.py`, CI Run `48831911719` (`15` screenshots) | Automated |
| **G-08** | Root Apache-2.0 `LICENSE` & `NOTICE` attribution | **PASSED** | `LICENSE`, `NOTICE`, `CITATION.cff` | **Approved** |
| **G-09** | Complete laboratory investigations (Cases 01–05) | **PARTIAL** | Cases 01, 02, 04, 05 executed; Case 03 Volatility 3 `BLOCKED` | PENDING INDEPENDENT REVIEW |
| **G-10** | AI evaluation & external DFIR reference validation | **PARTIAL** | Strict gates enforced (CI Run `48831911928` caught `qwen2.5:3b` failure); 100-scenario multi-model & NIST CFReDS pending Linux lab | PENDING INDEPENDENT REVIEW |
| **G-11** | Independent human acceptance (Security / DFIR / DPO / UAT) | **PENDING INDEPENDENT REVIEW** | `docs/audits/INDEPENDENT_REVIEW_PACK.md` | PENDING INDEPENDENT REVIEW |
| **G-12** | Session isolation & async race remediation | **PASSED** | `AbortController`, `sessionGenRef`, 401 auto-sign-out, `pageshow` bfcache guard (`8/8` live browser checks) | PENDING INDEPENDENT REVIEW |
| **G-13** | Cross-browser compatibility (Chromium / Firefox / WebKit) | **PASSED** | Chromium, Firefox & WebKit all PASSED in CI (`48831911677`) + local Edge CDP | Automated |
| **G-14** | Accessibility validation (WCAG 2.2 AA target) | **PARTIAL** | Non-colour-only `<StatusBadge>`, keyboard nav, WCAG AAA claim removed; axe-core + screen-reader audit pending | PENDING INDEPENDENT REVIEW |
| **G-15** | Full-stack Linux production deployment drill | **BLOCKED** | Dedicated Ubuntu 24.04 LTS staging host unavailable locally | PENDING INDEPENDENT REVIEW |
| **G-16** | Full-platform disaster recovery (RPO/RTO) | **PARTIAL** | PostgreSQL `pg_dump`/`psql` DR verified in CI; full S3+KMS+OIDC DR pending staging | PENDING INDEPENDENT REVIEW |
| **G-17** | Supply-chain security & SBOM | **PASSED** | CycloneDX SBOM (`22` components), `0` npm audit vulns, `0 shell=True`, HTTP security headers | PENDING INDEPENDENT REVIEW |
| **G-18** | Release integrity & reproducibility | **PASSED** | Deterministic dataset & screenshot SHA-256 manifests + offline verifiers | PENDING INDEPENDENT REVIEW |
| **G-19** | Production fail-closed startup configuration | **PASSED** | Rejects SQLite, `dev_local_jwks`, `http://` OIDC, `local_worm`, default KMS ID, wildcard CORS (`tests/test_production_readiness.py`) | Automated |
| **G-20** | Unvalidated forensic adapters & AI disabled by default in production | **PASSED** | `PRODUCTION_VALIDATED_METHODS` & `AI_ENABLED_IN_PRODUCTION=false` return `403` fail-closed (`tests/test_production_readiness.py`) | Automated |
| **G-21** | 5-role RBAC negative matrix & `404` non-member masking | **PASSED** | Verified across `owner`, `custodian`, `examiner`, `reviewer`, `auditor`, and outsider (`tests/test_production_readiness.py`) | PENDING INDEPENDENT REVIEW |
| **G-22** | Offline report 1-byte tampering, wrong-key & revoked-key rejection | **PASSED** | `tools/verify_report.py` verified against valid, 1-byte tampered, wrong-key, and revoked-key bundles | Automated |
| **G-23** | Upgrade, migration & rollback operational discipline | **PARTIAL** | `docs/operations/UPGRADE_AND_ROLLBACK.md` authored; live Linux staging drill pending `G-15` | PENDING INDEPENDENT REVIEW |
| **G-24** | Privacy, retention & legal-hold precedence governance | **PARTIAL** | `docs/governance/PRIVACY_AND_DATA_PROTECTION.md` authored; independent DPO DPIA pending `G-11` | PENDING INDEPENDENT REVIEW |
