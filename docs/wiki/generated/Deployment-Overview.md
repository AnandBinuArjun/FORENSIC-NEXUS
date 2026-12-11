[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Deployment Overview**

# Deployment Overview

> Local development, Docker Compose laboratory, and Linux production deployment topology.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Administrators, DevSecOps |
| **Implementation Status** | Documented / Lab Tested |
| **Validation Level** | Full Linux Prod Drill Pending |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `93ca66f` |

---

# Deployment & Operations Guide

**Status:** Docker Compose & Hardened Worker Dockerfiles Implemented (Live Docker Run Pending Docker Host); Kubernetes Proposed

## 1. Local & Docker Compose Development
- **Local Python/Node Dev (Tested):** Run `uvicorn app.main:app --app-dir services/api`, `python services/worker/worker.py`, and `npm run dev` in `apps/web`.
- **Docker Compose ([infra/docker-compose.yml](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/infra/docker-compose.yml)):** Pins PostgreSQL `16.6-alpine` (mounting `database/migrations/`), MinIO (`RELEASE.2024-11-07T00-52-20Z`), RabbitMQ (`3.13-management-alpine`), Keycloak (`26.0`), FastAPI API, hardened Worker (`read_only: true`, `cap_drop: [ALL]`, `no-new-privileges:true`, `:ro` vault mount), and Next.js Web UI. All host ports bind to `127.0.0.1` only.
- **External DFIR Worker Image ([services/worker/Dockerfile.forensics](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/services/worker/Dockerfile.forensics)):** Packages `sleuthkit`, `ewf-tools`, `yara`, `volatility3`, and `python-evtx` for isolated `--network=none` execution.

## 2. Production Configuration & Fail-Fast Security
Production (`ENVIRONMENT=production`) fails startup immediately unless all required controls are set (`services/api/app/config.py`):
- `DATABASE_URL` (PostgreSQL `asyncpg` using non-owner `app_runtime`, never SQLite)
- `AUTH_MODE=oidc`, `OIDC_ISSUER`, `OIDC_AUDIENCE`, `OIDC_JWKS_URL`
- `VAULT_BACKEND=s3`, `S3_ENDPOINT`, `EVIDENCE_BUCKET`, `DERIVED_BUCKET` (Object Lock enabled)
- `KMS_KEY_ID`, `CUSTODY_SIGNING_PRIVATE_KEY_B64` (injected at runtime via secrets manager)
- `AI_MODE=local`, `CLOUD_AI_ENABLED=false` (defaults)

## 3. Hybrid, Air-Gapped & Kubernetes Topologies
- **Air-Gapped:** Mirror signed container images, Python wheels, npm cache, offline symbol tables, and local Ollama models; disable external DNS and keep `CLOUD_AI_ENABLED=false`; verify manifests offline via `tools/verify_manifest.py`.
- **Kubernetes (Proposed):** Deploy API and Web in standard non-root pods; isolate workers on dedicated tainted nodes with strict `NetworkPolicy` (egress denied) and read-only rootfs.

## 4. Backup, Disaster Recovery & Upgrades
- Follow [docs/RECOVERY_PROCEDURE.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/RECOVERY_PROCEDURE.md) (initial target: metadata RPO 24h / RTO 8h) and run `tools/restore_drill.py` to verify restored vault hashes and custody checkpoints.
- Before upgrades: take a full backup, dry-run migrations in staging, verify backward compatibility, and maintain a documented rollback plan. Irreversible schema migrations require explicit human approval.
