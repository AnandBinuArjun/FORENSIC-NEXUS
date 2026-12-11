[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Testing Strategy & Automated Results**

# Testing Strategy & Automated Results

> Backend, PostgreSQL RLS, Object Lock, sandbox, session isolation, multi-browser Playwright, and documentation QA.

| Document Information | Details |
| :--- | :--- |
| **Audience** | QA Engineers, Developers |
| **Implementation Status** | Implemented |
| **Validation Level** | `42 passed, 2 skipped` locally + CI |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `c69ac0d` |

---

# Testing Strategy & Observed Verification Results

**Status:** Automated Suite Operational (`15 passed, 1 skipped` locally; Live PG 16 RLS configured in CI)

## 1. Testing Pyramid
- **Unit & Cryptographic Tests (`tests/test_crypto_and_verifier.py`):** RFC 8785 JCS canonicalisation vectors, NIST SHA-256 vectors, Ed25519 signing/tamper detection, offline manifest verifier CLI positive & negative tests.
- **Phase 1 Security & API Integration (`tests/test_api_phase1.py`):** OIDC negative cases (`401`), cross-case `404` masking, RBAC `403`, idempotency replay & `409` payload mismatch, two-phase streaming ingest, `0444` WORM lock, 1-byte tamper quarantine, stale upload reconciliation, custody transfer offer/accept, legal hold `409` blocking disposition, SQL migration `FORCE RLS` static check, and OpenAPI contract schema check.
- **Phase 2–5 Methodology & Adversarial AI (`tests/test_phases_2_to_5.py`):** Strict timestamp normalisation (no silent UTC), 3x deterministic EVTX parsing, malformed/binary EVTX visible failure, ZIP path-traversal rejection, CloudTrail/PCAP/static PE/OT CSV adapters, `tool_unavailable` visibility for absent external binaries, finding separation-of-duties (`reviewer != author`), Ed25519-signed reports, entity graph provenance, and AI cloud egress block (`403`), cross-case block (`404`), prompt-injection warnings, redaction, and abstention.
- **Restore Drill (`tests/test_restore_drill.py`):** Clean restore PASS and 1-byte tampered vault FAIL via `tools/restore_drill.py`.
- **Live PostgreSQL 16 RLS (`tests/test_postgres_rls.py`):** Tests non-owner `app_runtime` row isolation against a live PostgreSQL 16 instance when `POSTGRES_TEST_URL` is set.
- **Static Readiness & Supply-Chain Audits:** `tools/verify_readiness.py` (AST `shell=True` check, UI `dangerouslySetInnerHTML` check, secret/evidence hygiene, SBOM validity) and `npm audit` + `tsc --noEmit` + `next build`.

## 2. Actual Observed Results (2026-12-09, Windows 11 / Python 3.12.10 / Node 26.13.0)
| Command | Observed Outcome |
|---|---|
| `python -m pytest tests -v` | **15 passed, 1 skipped in 4.29s** (`test_live_postgres_rls_isolation_and_append_only_triggers` explicitly skipped — no PostgreSQL installed on host). |
| `python tools/verify_readiness.py` | **PASSED** (0 `shell=True`, 0 `dangerouslySetInnerHTML`, 0 secrets/evidence files, valid CycloneDX SBOM, `FORCE RLS` in all migrations). |
| `Set-Location "apps\web"; npm.cmd audit --audit-level=moderate` | **0 vulnerabilities** (`next@16.5.1`). |
| `Set-Location "apps\web"; npm.cmd run typecheck; npm.cmd run build` | **Exit code 0** (`tsc --noEmit` 0 errors; `Next.js 16.5.1` production build succeeded). |

## 3. Release Gates
No release may proceed with unresolved critical/high security defects, failing integrity or access-control tests, or unreviewed changes to custody cryptography, RLS, deletion, or AI egress. See [docs/TEST_TRACEABILITY.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/TEST_TRACEABILITY.md) and [docs/PRODUCTION_READINESS_CHECKLIST.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/PRODUCTION_READINESS_CHECKLIST.md).
