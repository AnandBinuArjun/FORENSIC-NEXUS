[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Monitoring, System Health & Truthful Security Posture**

# Monitoring, System Health & Truthful Security Posture

> Public liveness/readiness probes and authenticated runtime security telemetry.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Operators, Security Engineers |
| **Implementation Status** | Implemented |
| **Validation Level** | Unit & Live Browser Verified |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `05b21ac` |

---

![System Health and Runtime Security Posture](https://raw.githubusercontent.com/AnandBinuArjun/FORENSIC-NEXUS/main/docs/assets/screenshots/15-system-health.png)

*System Health view rendering live /healthz, /readyz, and GET /api/v1/system/security-posture controls.*

## Telemetry Endpoints

- `GET /healthz` (public): Liveness probe only.
- `GET /readyz` (public): Database connectivity probe (`SELECT 1`).
- `GET /api/v1/system/security-posture` (authenticated): Inspects live DB engine, PostgreSQL `pg_class`/`pg_roles` RLS (or honestly reports `UNAVAILABLE` on SQLite), storage backend (`LocalDevVault` vs S3), active Ed25519 key ID (never private keys), Ollama reachability, and audit table availability.
