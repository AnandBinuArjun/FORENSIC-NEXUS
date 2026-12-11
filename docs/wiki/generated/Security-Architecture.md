[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Security Architecture & Chain of Custody**

# Security Architecture & Chain of Custody

> Threat model, OIDC/RBAC, FORCE RLS, session isolation, Object Lock, Ed25519 custody, and responsible disclosure.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Security Engineers, Auditors |
| **Implementation Status** | Implemented |
| **Validation Level** | CI & Browser Security Verified |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `4da7015` |

---

# Security Architecture & Vulnerability Disclosure Policy

**Status:** Core Controls Implemented & Statically/CI Audited; Independent Human Review Pending ([docs/SECURITY_REVIEW_PACK.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/SECURITY_REVIEW_PACK.md))  
**Current Release Classification:** `v0.1.0-alpha` — **Not Production-Ready**

## 1. Supported Versions

| Version | Status | Security Updates |
| :--- | :--- | :--- |
| `main` (`v0.1.0-alpha`) | Active Alpha Development | Best-effort security fixes on `main` |
| Earlier commits / tags | Unsupported | Upgrade to latest `main` |

## 2. Security Architecture & Trust Boundaries
ForensicNexus enforces defence-in-depth across four trust boundaries: Browser UI &rarr; FastAPI Control Plane &rarr; PostgreSQL 16 (`FORCE RLS`) + Immutable WORM Vault &rarr; No-Network Isolated Workers.

Full STRIDE analysis (`TM-01` through `TM-10`) is maintained in [docs/THREAT_MODEL.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/THREAT_MODEL.md). Core implemented controls include:

- **Authentication:** OIDC JWT validation verifying `iss`, `aud`, `exp`, `nbf`, and JWKS signature (`RS256`/`ES256`/`EdDSA`); `alg=none` rejected (`401`). Production startup (`ENVIRONMENT=production`) fails closed if HTTPS OIDC, PostgreSQL, S3 Object Lock credentials, non-default KMS key ID, or safe CORS origins are absent.
- **Authorisation & Tenant Isolation:** Deny-by-default case membership (`owner`, `custodian`, `examiner`, `reviewer`, `auditor`). Non-members receive `404 Not Found` (preventing case UUID enumeration); insufficient roles receive `403 Forbidden`. PostgreSQL `FORCE ROW LEVEL SECURITY` enforces membership at the database layer using non-owner `app_runtime` (never granted `BYPASSRLS`).
- **Custody & Tamper Resistance:** Append-only PostgreSQL triggers (`BEFORE UPDATE OR DELETE`) on `custody_events`, `custody_checkpoints`, `audit_logs`, and `ai_audit_logs`; RFC 8785 JCS + SHA-256 chaining + Ed25519 signatures + external signed checkpoints.
- **Malicious Evidence Isolation:** Zero `shell=True` anywhere (verified by AST scan in `tools/verify_readiness.py`), ZIP path-traversal and zip-bomb rejection, static-only malware analysis (zero execution), hardened worker containers (`read_only: true`, `cap_drop: [ALL]`, `--network=none`, `:ro` vault mount). Unvalidated forensic adapters are disabled by default in production (`403`).
- **AI Governance:** External cloud AI is disabled by default (`CLOUD_AI_ENABLED=false`) and all AI inference is disabled by default in production (`AI_ENABLED_IN_PRODUCTION=false`) pending multi-model evaluation.
- **Web Security:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store`, strict CSP, and zero `dangerouslySetInnerHTML`.
- **Supply-Chain Security:** Pinned dependencies (`services/api/requirements.txt`, `apps/web/package.json` with `next@16.5.1` at **0 npm audit vulnerabilities**), CycloneDX 1.5 SBOM ([docs/sbom.cdx.json](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/sbom.cdx.json)), and SHA-256 release artefact preparation workflow (cryptographic release signing planned prior to Beta/RC).

## 3. Responsible Vulnerability Disclosure
**Do not report security vulnerabilities via public GitHub issues or discussions.**

1. Report suspected vulnerabilities privately by email to the Lead Maintainer, **Anand Binu Arjun**, at [anandbinuarjun@zohomail.eu](mailto:anandbinuarjun@zohomail.eu), or via the repository's Private Vulnerability Reporting flow once enabled on GitHub: `https://github.com/AnandBinuArjun/FORENSIC-NEXUS/security/advisories/new`.
2. Include reproduction steps, affected component/commit SHA, and potential security impact. Do **not** attach confidential evidence, private keys, bearer tokens, or live customer data.
3. The maintainer will review reports on a best-effort basis, confirm reproducibility, coordinate remediation, and credit reporters who wish to be acknowledged.

## 4. Scope, Limitations & Non-Accreditation
- `LocalDevVault` (`local_worm` / `0444`) is for development and laboratory testing only; it is **not** compliance-mode WORM storage and is rejected at startup in production.
- Production deployments require S3 Object Lock (`COMPLIANCE` mode), external KMS key management, TLS 1.3 ingress, dedicated Linux staging verification (`G-15`), and controller-approved data protection governance ([docs/governance/PRIVACY_AND_DATA_PROTECTION.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/governance/PRIVACY_AND_DATA_PROTECTION.md)).
- Cryptographic integrity and signed reports do **not** automatically establish factual accuracy or legal admissibility, and ForensicNexus makes **no** claim of formal regulatory certification or forensic laboratory accreditation.

---

# ForensicNexus — Application & Supply-Chain Security Assessment

**Date:** 2026-12-11  
**Baseline Commit:** `545c320`  
**Creator & Lead Developer:** Anand Binu Arjun ([abarjun.online](https://abarjun.online))

## 1. Automated Security Verification Executed
| Check | Command | Observed Result |
| :--- | :--- | :--- |
| **Live Browser Session Isolation & Security Headers** | `python scripts/documentation/test_session_isolation_browser.py` | **PASSED** (`8/8` checks: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, User A/B isolation, Sign-Out DOM/storage purge, Back-navigation block, `404` non-member masking, HTTP `401` auto-sign-out, `0` uncaught JS errors) |
| **Frontend Supply-Chain Audit (`npm audit`)** | `cd apps/web; npm.cmd audit --json` | **PASSED** (`0` info, `0` low, `0` moderate, `0` high, `0` critical) |
| **CycloneDX 1.5 SBOM Generation** | `python tools/generate_sbom.py` | **PASSED** (`22` pinned components in `docs/sbom.cdx.json`) |
| **Static Hygiene & Security Audit** | `python tools/verify_readiness.py` | **PASSED** (`0 shell=True`, `0 dangerouslySetInnerHTML`, `0` secrets/evidence files, `FORCE RLS` in all SQL migrations) |
| **Backend Auth, Vault, Custody & Posture Suite** | `python -m pytest -q` | **PASSED** (`42 passed, 2 skipped` locally; PostgreSQL RLS & RustFS Object Lock run in Linux CI) |

## 2. Honest Residual Security Risks & Roadmap
- **Token Storage:** Current OIDC Bearer JWT uses `window.sessionStorage` (cleared on sign-out, HTTP 401, and tab close). Production deployments exposed to untrusted browser extensions should evaluate a BFF architecture with `Secure`, `HttpOnly`, `SameSite=Strict` cookies and CSRF tokens.
- **External Scanners & Penetration Testing:** Automated checks do not constitute vulnerability-free certification; independent third-party penetration testing (`G-11`) remains required prior to production use.
