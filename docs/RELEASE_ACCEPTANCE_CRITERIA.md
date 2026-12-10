# v0.1.0-alpha Release Acceptance Criteria & Validation Summary (Tasks 19–20)

**Date:** 2026-12-10  
**Current Status:** **`v0.1.0-alpha` Pre-Release — Not Production-Ready**

| Gate | Requirement | Actual Verification Result | Evidence / Commit | Independent Human Sign-Off |
|---|---|---|---|---|
| **G-01** | Live PostgreSQL 16 `FORCE RLS` & 10 adversarial checks | **PASSED** (GitHub Actions CI) | `d95cc5a` (`backend-tests`) | Pending |
| **G-02** | Live S3 Object Lock `COMPLIANCE` + `403` deletion block | **PASSED** (GitHub Actions CI on RustFS Apache-2.0) | `d95cc5a` (`object-lock-validation`) | Pending |
| **G-03** | Live `--network=none --read-only` sandbox + 3x YARA/Sleuth Kit | **PASSED** (GitHub Actions CI) | `d95cc5a` (`forensics-sandbox-validation`) | Pending |
| **G-04** | Bounded-memory 1 GiB streaming ingest | **PASSED** (`1.01 MiB` peak heap on 1,024 MiB) | `tools/benchmark_ingest.py` | Automated |
| **G-05** | Signed JSON/Markdown/HTML/PDF/DOCX report export + offline verifier | **PASSED** (`tests/test_phase3_operational.py`, `tools/verify_report.py`) | Local verified | Pending |
| **G-06** | Frontend build, strict TS & `0` npm audit vulnerabilities | **PASSED** (`Next.js 16.5.1`, `web-build` CI) | `d95cc5a` | Automated |
| **G-07** | Documentation QA & MkDocs strict build | **PASSED** (`0` broken links, `mkdocs build --strict`) | `f25fae4` | Automated |
| **G-08** | Root Apache-2.0 `LICENSE` & `NOTICE` files | **PASSED** (Maintainer approved & committed) | `LICENSE`, `NOTICE` | **Approved** |
| **G-09** | Live Playwright screenshots & 5 completed reference case studies | **Pending Playwright / Linux Lab Host** (`0` fabricated) | `docs/SCREENSHOTS.md` | **Pending** |
| **G-10** | Live Ollama daemon evaluation & external DFIR NIST CFReDS datasets | **Pending Ollama / Linux Lab Host** | `docs/validation/ENVIRONMENT_REPORT.md` | **Pending** |
| **G-11** | Independent security, DPO/legal & DFIR investigator UAT sign-off | **Pending Human Review** | `docs/SECURITY_REVIEW_PACK.md` | **Pending** |
