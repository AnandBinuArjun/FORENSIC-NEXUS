# Independent Security Architecture Review Pack

**Purpose:** Provides exact code and schema references for independent human review of all high-risk security boundaries (per `AGENTS.md`: custody, crypto, authorisation, deletion, and AI egress).

## Review Scope & Verification Targets

| Domain | Primary Files to Inspect | Automated Verification | Human Sign-Off |
|---|---|---|---|
| **Custody & Crypto** | `services/api/app/crypto.py`, `services/api/app/custody.py`, `tools/verify_manifest.py` | RFC 8785 JCS vectors, Ed25519 tamper tests, offline CLI verifier (`tests/test_crypto_and_verifier.py`) | `[ ]` Pending |
| **PostgreSQL RLS & Append-Only** | `database/migrations/001_core.sql`, `002_rls_and_governance.sql`, `003_phases_2_to_5.sql` | Static SQL check passed; live PG 16 test in `tests/test_postgres_rls.py` (CI) | `[ ]` Pending |
| **OIDC Auth & RBAC** | `services/api/app/auth.py`, `services/api/app/routes/cases.py` | 401/403/404 negative tests (`tests/test_api_phase1.py`) | `[ ]` Pending |
| **Vault WORM & Deletion** | `services/api/app/vault.py`, `services/api/app/routes/custody.py` | `0444` lock, 1-byte tamper quarantine, legal hold `409`, dual approval (`tests/test_api_phase1.py`) | `[ ]` Pending |
| **Worker Isolation & Static Safety** | `services/worker/adapters/base.py`, `services/worker/Dockerfile.forensics`, `infra/docker-compose.yml` | Zero `shell=True`, ZIP traversal rejection (`tests/test_phases_2_to_5.py`) | `[ ]` Pending |
| **AI Egress & Prompt Injection** | `services/api/app/routes/ai.py` | Cloud blocked `403`, cross-case `404`, injection warnings, redaction (`tests/test_phases_2_to_5.py`) | `[ ]` Pending |

**Independent Reviewer:** `TBD` | **Date:** `TBD` | **Result:** `Pending Human Sign-Off`
