# Security Architecture & Vulnerability Disclosure Policy

**Status:** Core Controls Implemented & Statically Audited; Independent Human Review Pending ([docs/SECURITY_REVIEW_PACK.md](docs/SECURITY_REVIEW_PACK.md))

## 1. Security Architecture & Trust Boundaries
ForensicNexus enforces defence-in-depth across four trust boundaries: Browser UI &rarr; FastAPI Control Plane &rarr; PostgreSQL 16 (`FORCE RLS`) + Immutable WORM Vault &rarr; No-Network Isolated Workers.

## 2. Threat Model & STRIDE Controls
Full STRIDE analysis (`TM-01` through `TM-10`) is maintained in [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md). Core implemented controls include:

- **Authentication:** OIDC JWT validation verifying `iss`, `aud`, `exp`, `nbf`, and JWKS signature (`RS256`/`ES256`/`EdDSA`); `alg=none` rejected (`401`). Production startup fails fast if OIDC, PostgreSQL, S3 Object Lock, or KMS signing keys are absent.
- **Authorisation & Tenant Isolation:** Deny-by-default case membership (`owner`, `custodian`, `examiner`, `reviewer`, `auditor`). Non-members receive `404 Not Found` (preventing case UUID enumeration); insufficient roles receive `403 Forbidden`. PostgreSQL `FORCE ROW LEVEL SECURITY` enforces membership at the database layer using non-owner `app_runtime` (never granted `BYPASSRLS`).
- **Custody & Tamper Resistance:** Append-only PostgreSQL triggers (`BEFORE UPDATE OR DELETE`) on `custody_events`, `custody_checkpoints`, `audit_logs`, and `ai_audit_logs`; RFC 8785 JCS + SHA-256 chaining + Ed25519 signatures + external signed checkpoints.
- **Malicious Evidence Isolation:** Zero `shell=True` anywhere (verified by AST scan in `tools/verify_readiness.py`), ZIP path-traversal and zip-bomb rejection, static-only malware analysis (zero execution), hardened worker containers (`read_only: true`, `cap_drop: [ALL]`, `--network=none`, `:ro` vault mount).
- **Web Security:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store`, strict CSP, and zero `dangerouslySetInnerHTML`.
- **Supply-Chain Security:** Pinned dependencies (`services/api/requirements.txt`, `apps/web/package.json` with `next@16.5.1` at **0 npm audit vulnerabilities**), CycloneDX 1.5 SBOM ([docs/sbom.cdx.json](docs/sbom.cdx.json)), and gated signed release workflow.

## 3. Responsible Vulnerability Disclosure
**Do not report security vulnerabilities via public GitHub issues.**

1. Report suspected vulnerabilities privately via GitHub Private Vulnerability Reporting (Security Advisories) or directly by email to **Anand Binu Arjun** ([anandbinuarjun@zohomail.eu](mailto:anandbinuarjun@zohomail.eu)).
2. Include reproduction steps, affected component/version, and potential impact. Do **not** attach confidential evidence or live customer data.
3. Maintainers aim to acknowledge reports within 72 hours, assess scope, prepare a fix, and coordinate responsible disclosure.

## 4. Limitations & Non-Accreditation
Local filesystem WORM (`0444`) is intended for development and testing; production deployments require S3 Object Lock (`COMPLIANCE` mode), external KMS key management, TLS/mTLS ingress, and controller-approved UK GDPR / DPA 2018 governance ([docs/DATA_PROTECTION_AND_RETENTION.md](docs/DATA_PROTECTION_AND_RETENTION.md)). ForensicNexus makes no claim of formal security certification or forensic laboratory accreditation.
