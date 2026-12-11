[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Troubleshooting**

# Troubleshooting

> Diagnostic commands and safe remediation steps for common setup, auth, vault, and engine errors.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Operators, Developers, Investigators |
| **Implementation Status** | Active Reference |
| **Validation Level** | Maintained |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `05b21ac` |

---

# Troubleshooting

### `422 Unprocessable Entity`: Missing or short `Idempotency-Key`
All mutating `POST` endpoints require an `Idempotency-Key` header between 8 and 128 characters. Reusing the same key with a different JSON body returns `409 Conflict`.

### `409 Conflict` during Evidence Finalisation
The server-side streaming SHA-256 or byte count did not match `expected_sha256` / `expected_size_bytes`. The evidence has been automatically transitioned to `quarantined` and logged in `custody_events`.

### Worker run fails with `tool_unavailable`
The requested external DFIR binary (e.g., `fls`, `ewfinfo`, `vol`, `yara`) is not installed on the worker host. Use `services/worker/Dockerfile.forensics` on a Docker host or select a validated pure-Python adapter (`windows.evtx` XML/JSONL, `file.metadata`, `cloud.audit`, `network.pcap_email`, `malware.static`, `mobile_ot.import`).

### `test_live_postgres_rls_isolation_and_append_only_triggers` is skipped locally
This test requires a live PostgreSQL 16 database with `001`–`003` migrations applied and `POSTGRES_TEST_URL` set. Run `bash infra/scripts/run_live_verification.sh` on a Docker host or view the GitHub Actions CI run.
