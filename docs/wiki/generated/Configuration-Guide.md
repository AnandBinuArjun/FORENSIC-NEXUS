[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Configuration Guide**

# Configuration Guide

> Environment variables, fail-fast production guards, and security settings.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Administrators, DevSecOps |
| **Implementation Status** | Implemented |
| **Validation Level** | Unit & CI Validated |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `3d7220a` |

---

## Core Environment Variables (`services/api/app/config.py`)

| Variable | Default (Dev) | Production Requirement |
| :--- | :--- | :--- |
| `ENVIRONMENT` | `development` | `production` (triggers fail-fast security validator) |
| `DATABASE_URL` | `sqlite+aiosqlite:///./.forensicnexus_dev.db` | PostgreSQL 16 (`postgresql+asyncpg://...`) |
| `AUTH_MODE` | `dev_local_jwks` | `oidc` (with `OIDC_ISSUER`, `OIDC_AUDIENCE`, `OIDC_JWKS_URL`) |
| `VAULT_BACKEND` | `local_worm` | `s3` (with `S3_ENDPOINT`, bucket Object Lock Compliance Mode) |
| `KMS_KEY_ID` | `local-ed25519-v1` | Persistent KMS/HSM key identifier |
| `CLOUD_AI_ENABLED` | `false` | `false` (external cloud AI disabled by default) |
| `OLLAMA_BASE_URL` | `""` (unset) | Local Ollama URL (e.g. `http://127.0.0.1:11434`) |
| `NEXT_PUBLIC_API_BASE_URL` | `http://127.0.0.1:8000` | HTTPS reverse-proxy API URL |
