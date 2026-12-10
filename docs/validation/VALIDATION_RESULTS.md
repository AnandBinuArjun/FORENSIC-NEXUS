# Validation Results Summary

**Last Updated:** 2026-12-10

| Validation Category | Environment | Result | Evidence |
|---|---|---|---|
| **Unit, Crypto, Offline Verifiers, Vault Security, Phase 1–5 API & Adapters** | Local Windows 11 / Python 3.12.10 | **23 passed, 1 skipped** (`0` warnings) | `python -m pytest tests -v` |
| **Live PostgreSQL 16 Adversarial RLS Suite** | GitHub Actions Ubuntu + PostgreSQL 16.6 | **Passed on `4f82771`**; expanded with cross-case FK, duplicate seq, & worker role tests (pending next push) | `tests/test_postgres_rls.py`, `.github/workflows/ci.yml` |
| **Static Security & Hygiene Audit** | Local Windows 11 | **PASSED** (`0` `shell=True`, `0` `dangerouslySetInnerHTML`, `0` secrets/evidence) | `python tools/verify_readiness.py` |
| **Documentation Link, Mermaid & MkDocs QA** | Local + GitHub Actions CI | **PASSED** (`0` broken links; `mkdocs build --strict` passed on `4f82771`) | `scripts/documentation/validate_assets.py` |
| **Frontend Typecheck, Build & `npm audit`** | Local Windows 11 + GitHub Actions CI | **PASSED** (`Next.js 16.5.1`, `0` vulnerabilities, `0` TS errors) | `apps/web` CI `web-build` |
| **100 MiB Streaming Ingest Benchmark** | Local Windows 11 (8 cores) | **343.36 MiB/s stage / 232.56 MiB/s lock / 1.01 MiB peak heap** | `tools/benchmark_ingest.py` |
| **Isolated `--network=none` Forensics Sandbox (`Dockerfile.forensics`)** | GitHub Actions Ubuntu CI (newly added) | **Configured in CI; pending push** | `.github/workflows/ci.yml` (`forensics-sandbox-validation`) |
| **External DFIR Reference Datasets (NIST CFReDS / Digital Corpora)** | Linux Lab Host Required | **Unvalidated** | `docs/METHOD_REGISTER.md` |
| **Live Playwright Screenshots** | Playwright Host Required | **Blocked locally (0 fabricated)** | `docs/SCREENSHOTS.md` |
