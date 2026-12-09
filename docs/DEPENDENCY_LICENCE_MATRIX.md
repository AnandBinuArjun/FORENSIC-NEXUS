# Dependency & Licence Matrix

**Project Licence:** Apache-2.0 (proposed in `README.md`)  
**Policy:** All core runtime dependencies must be compatible with Apache-2.0. Copyleft (GPL/AGPL) tools, if used in later phases or dev infrastructure, must run as separate isolated processes/services (never linked into core Apache-2.0 Python/TypeScript code) with explicit licence notices.

## Phase 1 Core Dependencies (Implemented / Required)

| Component | Package / Image | Version (Pinned) | Licence | Purpose | Compatibility & Notes |
|---|---|---|---|---|---|
| **API** | `fastapi` | `0.165.0` | MIT | Typed REST API framework | Compatible |
| **API** | `uvicorn` | `0.54.0` | BSD-3-Clause | ASGI server | Compatible |
| **API** | `pydantic` | `2.14.4` | MIT | Request/response schema validation | Compatible |
| **API** | `pydantic-settings` | `2.16.3` | MIT | Environment config validation | Compatible |
| **API** | `SQLAlchemy` | `2.1.9` | MIT | Async ORM & SQL core | Compatible |
| **API** | `alembic` | `1.20.1` | MIT | Database migrations | Compatible |
| **API** | `asyncpg` | `0.32.0` | Apache-2.0 | Async PostgreSQL driver | Compatible |
| **API/Test** | `aiosqlite` | `0.22.1` | MIT | Local/test async SQLite driver (unit/API fallback only; Postgres required for RLS) | Compatible |
| **Crypto** | `cryptography` | `50.0.2` | Apache-2.0 / BSD-3-Clause | Ed25519 signing/verification, SHA-256 | Compatible |
| **Auth** | `python-jose` | `3.5.0` | MIT | OIDC JWT/JWK verification | Compatible (verify CVE status; `cryptography` backend) |
| **HTTP** | `httpx` | `0.28.1` | BSD-3-Clause | Async HTTP client (JWKS fetch, S3, tests) | Compatible |
| **Test** | `pytest` | `9.2.0` | MIT | Test runner | Compatible |
| **Test** | `pytest-asyncio` | `1.5.0` | Apache-2.0 | Async test support | Compatible |
| **UI** | `next` | `15.x` (pinned in `package.json`) | MIT | Investigator web UI | Compatible |
| **UI** | `react` / `react-dom` | `19.x` (pinned in `package.json`) | MIT | UI rendering | Compatible |
| **UI** | `typescript` | `5.x` (pinned in `package.json`) | Apache-2.0 | Strict type checking | Compatible |
| **Infra** | `postgres` (Docker) | `16.6-alpine` | PostgreSQL License | Authoritative metadata + RLS | Compatible |
| **Infra** | `minio/minio` (Docker) | `RELEASE.2024-11-07T00-52-20Z` | AGPL-3.0 | Dev S3 Object Lock store | Separate service over S3 HTTP API; not linked into code. |
| **Infra** | `rabbitmq` (Docker) | `3.13-management-alpine` | MPL-2.0 | Dev AMQP broker | Separate service over AMQP. |
| **Infra** | `quay.io/keycloak/keycloak` | `26.0` | Apache-2.0 | Dev OIDC IdP | Compatible |

## Planned Phase 2–4 Forensic Engines (Deferred — Licence Verification Required Before Integration)

| Phase | Tool | Intended Licence | Integration Boundary | Status |
|---|---|---|---|---|
| Phase 2 | `python-evtx` / `evtx` | Apache-2.0 / MIT | Python library or isolated CLI adapter | Pending Phase 2 |
| Phase 2 | The Sleuth Kit (`tsk`) / `libewf` | IPL-1.0 / CPL-1.0 / LGPL-3.0 | Isolated worker CLI subprocess (`fls`, `icat`, `ewfinfo`) | Pending Phase 2 |
| Phase 2 | Volatility 3 | VSL-1.0 (Volatility Software License) | Isolated worker subprocess; verify VSL commercial/public terms | Pending Phase 2 |
| Phase 2 | Plaso (`log2timeline`) | Apache-2.0 | Isolated worker subprocess | Pending Phase 2 |
| Phase 3 | Dissect (`dissect.*`) | Apache-2.0 | Isolated worker Python/CLI | Pending Phase 3 |
| Phase 3 | Zeek | BSD-3-Clause | Isolated worker subprocess | Pending Phase 3 |
| Phase 3 | TShark (Wireshark) | **GPL-2.0-or-later** | **Must** run as isolated CLI subprocess only; never link | Pending Phase 3 |
| Phase 3 | YARA / `yara-x` | BSD-3-Clause / Apache-2.0 | Isolated worker | Pending Phase 3 |
| Phase 3 | FLARE `capa` | Apache-2.0 | Isolated worker | Pending Phase 3 |
| Phase 4 | Ollama | MIT | Local AI service over HTTP | Pending Phase 4 |
