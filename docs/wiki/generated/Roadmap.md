[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Roadmap**

# Roadmap

> Completed v0.1.0-alpha milestones, active work, and planned capabilities.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Community, Maintainers |
| **Implementation Status** | Active |
| **Validation Level** | Maintained |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `0085a49` |

---

# ForensicNexus Implementation Roadmap

**Last Updated:** 2026-12-09

## Milestone Status Overview

| Phase | Scope | Current Status | Verification & Remaining Gate |
|---|---|---|---|
| **Phase 0** | Gap inventory, ADRs, threat model, licence matrix, method register, SQL migrations (`001`–`003`), typed OpenAPI 3.1 | **Complete** | All governance artefacts and schemas verified. |
| **Phase 1** | OIDC/RBAC/404 masking, multi-tenant cases, two-phase streaming ingest, local WORM vault, RFC 8785 + Ed25519 custody & external checkpoints, offline manifest verifier, legal holds, dual-approval disposition, outbox worker, Next.js UI, Docker Compose | **Core Complete (Local Verified)** | 15/15 local pytest tests pass; `next@16.5.1` builds with 0 vulnerabilities. Live PostgreSQL 16 RLS & MinIO Object Lock pending Docker host. |
| **Phase 2** | Allowlisted analysis runs, EVTX XML/JSONL parser (3x determinism), file metadata & safe ZIP guard, strict UTC/original timeline, cited findings (`reviewer != author`), Ed25519-signed reports | **Core Complete (Lab Fixtures)** | Pure-Python methods verified; binary EVTX, Sleuth Kit, `libewf`, and Volatility 3 pending isolated container validation. |
| **Phase 3** | AWS/Azure/GCP read-only audit log normalisers, pure-Python libpcap & RFC 5322 `.eml` parser, static-only PE/ELF IOC analyzer, external CLI adapters (Plaso, Dissect, Zeek, TShark, YARA, capa) | **Core Complete (Imported/Static)** | Pure-Python adapters verified; external CLI binaries marked `Unvalidated` until tested in `Dockerfile.forensics`. |
| **Phase 4** | Case-scoped entity graph with artefact provenance & accessible UI table; local-first AI gateway with case isolation, redaction preview, prompt-injection defence, abstention, and cloud egress block | **Core Complete (Adversarially Tested)** | Grounded extractive & policy gates verified; live Ollama model evaluation & CTI feed connectors planned. |
| **Phase 5** | Imported mobile backup JSON & OT/ICS CSV normalisers, CycloneDX SBOM, restore drill automation, CI/CD & gated signed release workflows, documentation portal | **Core Complete** | Local restore drill & static readiness audit passed; live Docker/PG verification (`infra/scripts/run_live_verification.sh`) & human review gates pending. |

## Known Blockers & Technical Debt
1. **Docker & PostgreSQL Host Execution:** Execute `infra/scripts/run_live_verification.sh` on a Docker-enabled host to close the live PostgreSQL 16 RLS and MinIO Object Lock gates.
2. **External DFIR Engine Validation:** Validate `Dockerfile.forensics` binaries against licensed NIST CFReDS / Digital Corpora ground-truth datasets and obtain independent reviewer sign-off in [docs/METHOD_REGISTER.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/METHOD_REGISTER.md).
3. **Browser Forensics & Optional Projections:** Dedicated Chromium/Firefox/Safari SQLite parsers, OpenSearch, and Neo4j remain planned for future releases after baseline profiling.
4. **Live Playwright Screenshots:** Capture genuine UI screenshots on a Playwright-enabled host using `scripts/documentation/capture_screenshots.py`.
