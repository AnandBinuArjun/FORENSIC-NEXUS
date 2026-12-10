# Security Remediation Report (Phase 2 Hardening)

**Date:** 2026-12-10

| ID | Issue | Remediation Implemented | Regression Test |
|---|---|---|---|
| **SEC-01** | `str.startswith` sibling-prefix path containment bypass in `vault.py` | Replaced with `Path.is_relative_to()`, per-component symlink checks, and strict regex identifier validation. | `test_sibling_prefix_traversal_blocked` |
| **SEC-02** | Concurrent upload overwrite & version substitution in `vault.py` | Atomic `O_CREAT \| O_EXCL \| O_NOFOLLOW` (`_open_exclusive_nofollow`) + `_validate_version_matches_key()`. | `test_concurrent_duplicate_upload_overwrite_rejected`, `test_version_substitution_rejected` |
| **SEC-03** | Whole-file RAM buffering & missing S3 Object Lock in `vault.py` | Implemented bounded-memory S3 Multipart Streaming (`S3ObjectLockVault`: 8 MiB parts, `AbortMultipartUpload` on error, `COMPLIANCE` retention, legal holds, SSE-AES256, `verify_storage_configuration()`). Reclassified local `0444` as `LocalDevVault` (not true WORM). | `test_s3_object_lock_multipart_streaming_abort_and_config_check` |
| **SEC-04 / SEC-07** | PostgreSQL RLS cross-tenant session leakage in `app_is_case_member` & shallow RLS tests | Fixed `app_is_case_member` to check `p_tenant_id::text IS DISTINCT FROM current_setting('app.current_tenant_id', true)`; expanded `tests/test_postgres_rls.py` to 10 adversarial checks (role hardening, `SET ROLE` block, pool isolation, cross-tenant, append-only triggers, finding `CHECK`, rollback, duplicate seq, cross-case FK, worker permissions). | `tests/test_postgres_rls.py` (PostgreSQL 16 CI) |
| **SEC-05** | Dev defaults in Compose & lack of `--network=none` parser separation | Created `infra/docker-compose.prod.yml`, `infra/docker-compose.forensics.yml`, `infra/.env.production.example`, `infra/nginx/tls.conf`, `bootstrap_object_lock.sh`, and `verify_production.sh` (wired into CI `forensics-sandbox-validation`). | `infra/scripts/verify_production.sh` (CI) |
