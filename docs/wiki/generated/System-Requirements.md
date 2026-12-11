[Home](Home) &rsaquo; [Home](Home) &rsaquo; **System Requirements**

# System Requirements

> Tested development prerequisites and recommended Linux laboratory specifications.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Administrators, Developers |
| **Implementation Status** | Active Reference |
| **Validation Level** | Verified on Windows & Ubuntu 24.04 CI |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `c69ac0d` |

---

## Tested Development Minimums

| Component | Tested Requirement |
| :--- | :--- |
| **OS** | Linux (Ubuntu 24.04 LTS / CI verified) or Windows 11 (local dev) |
| **Python** | Python `3.12+` |
| **Node.js** | Node.js `22+` (`Next.js 16.5.1`, `TypeScript 5.7.3`) |
| **Database** | SQLite (dev only) or PostgreSQL `16` (required for `FORCE ROW LEVEL SECURITY`) |
| **Storage** | `LocalDevVault` (dev only) or S3 Object Lock (`COMPLIANCE` mode, RustFS/MinIO/S3) |

## Recommended Full Laboratory Specifications

- **CPU:** 8+ cores
- **Memory:** 32 GiB RAM (for Docker forensic containers + local Ollama inference)
- **Storage:** 250+ GiB SSD
- **Container Engine:** Docker Engine + Docker Compose v2
