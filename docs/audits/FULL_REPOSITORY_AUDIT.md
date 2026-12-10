# Full Repository Audit (Phase 0)

**Audit Date:** 2026-12-10  
**Baseline Commit:** `741607a` (`origin/main`)  
**Repository:** `https://github.com/AnandBinuArjun/FORENSIC-NEXUS`

## 1. Executive Assessment
ForensicNexus has a strong architectural foundation: typed FastAPI control plane (`services/api`), PostgreSQL 16 migrations with `FORCE ROW LEVEL SECURITY` (`database/migrations/001–003`), RFC 8785 JCS + Ed25519 custody ledger with offline verifier (`tools/verify_manifest.py`), transactional outbox worker (`services/worker`), Next.js 16.5.1 UI (`apps/web`), and green GitHub Actions CI (`ForensicNexus CI` and `Documentation QA & Portal Build`).

However, a deep security and operational audit reveals **critical hardening gaps** that must be remediated before claiming operational or production readiness:
1. **Path-containment weakness & missing S3 Object Lock in `services/api/app/vault.py`:** `_resolve_under` uses `str(target).startswith(str(base))` (vulnerable to sibling-prefix confusion such as `/vault_evil`), lacks symlink and atomic `O_EXCL` overwrite checks, and only implements local filesystem storage (local `0444` is **not** genuine WORM storage).
2. **PostgreSQL RLS test depth (`tests/test_postgres_rls.py`):** Currently verifies single-tenant member vs non-member `SELECT`, but lacks adversarial multi-tenant, connection-pool context reset, membership revocation, append-only trigger rejection, finding-approval separation, and privilege-escalation (`SET ROLE`) tests.
3. **Docker production separation (`infra/docker-compose.yml`):** Mixes dev defaults (`fn_dev_change_me`, `AUTH_MODE: dev_local_jwks`, `VAULT_BACKEND: local_worm`) without a dedicated production topology (`infra/docker-compose.prod.yml`), TLS ingress, resource limits, Object Lock bucket bootstrap, or network isolation between orchestrator and untrusted parser execution.
4. **Forensic & AI feature depth:** Ollama HTTP integration is not yet wired (only extractive grounded fallback), browser SQLite / Windows binary artefact parsers (LNK, Recycle Bin `$I`) / MBOX / VPC Flow / GuardDuty / Entra ID / M365 / MQTT / CAN bus parsers are missing, and offline report package verification (`tools/verify_report.py`) does not yet exist.
5. **External host dependencies:** `docker`, `psql`, `playwright`, and external DFIR binaries (`fls`, `ewfinfo`, `vol`, `log2timeline.py`, `target-query`, `zeek`, `tshark`, `yara`, `capa`) are not installed on this Windows host; live runtime validation of those components must run on a Docker/Linux lab host or CI.

## 2. README Claim Verification Matrix
| Claim in README.md | Verified Against Code/Tests | Audit Verdict |
|---|---|---|
| FastAPI `0.165.0`, Next.js `16.5.1`, Python `3.12`, `0` npm audit vulns | Matches `requirements.txt`, `package.json`, `sbom.cdx.json` | **Accurate** |
| Local WORM (`0444`) vault | `services/api/app/vault.py` sets `0444` | **Needs Remediation:** Must NOT describe `0444` as genuine immutable WORM; implement real S3 Object Lock backend |
| PostgreSQL 16 `FORCE RLS` verified in CI | `ci.yml` passed on `741607a` | **Partially Verified:** Expand `test_postgres_rls.py` to adversarial multi-tenant & trigger tests |
| External DFIR tools marked `Blocked` / `Unvalidated` | Matches `METHOD_REGISTER.md` & `adapters/registry.py` | **Accurate** |
| Screenshots marked `Pending Playwright Host` | Zero fabricated screenshots | **Accurate** |
