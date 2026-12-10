<div align="center">

<img src="docs/assets/branding/forensicnexus-banner.svg" alt="ForensicNexus — Acquire. Preserve. Analyse. Reconstruct. Prove." width="100%" />

<h1>ForensicNexus</h1>

<p><strong>Acquire. Preserve. Analyse. Reconstruct. Prove.</strong></p>

<p>
  <em>Evidence Before Intelligence. Verification Before Conclusion.</em><br />
  Free, open-source, evidence-first Digital Forensics and Incident Response (DFIR) platform designed for local, private cloud, hybrid, and air-gapped deployments.
</p>

<p>
  <a href="#overview">Overview</a> &middot;
  <a href="#platform-capabilities">Capabilities</a> &middot;
  <a href="#application-showcase">Screenshots</a> &middot;
  <a href="#system-architecture">Architecture</a> &middot;
  <a href="#quick-start">Quick Start</a> &middot;
  <a href="docs/README.md">Documentation</a> &middot;
  <a href="SECURITY.md">Security</a> &middot;
  <a href="CONTRIBUTING.md">Contributing</a> &middot;
  <a href="ROADMAP.md">Roadmap</a>
</p>

<p>
  <a href="https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/workflows/ci.yml"><img src="https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/workflows/ci.yml/badge.svg" alt="ForensicNexus CI" /></a>
  <a href="https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/workflows/documentation.yml"><img src="https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/workflows/documentation.yml/badge.svg" alt="Documentation QA" /></a>
  <img src="https://img.shields.io/badge/Python-3.12-2563EB?style=flat-square&logo=python&logoColor=white" alt="Python 3.12" />
  <img src="https://img.shields.io/badge/FastAPI-0.165.0-14B8A6?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI 0.165.0" />
  <img src="https://img.shields.io/badge/Next.js-16.5.1-080C14?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 16.5.1" />
  <img src="https://img.shields.io/badge/PostgreSQL-16%20FORCE%20RLS-1E40AF?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 16 FORCE RLS" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/Licence-Apache--2.0-0F766E?style=flat-square" alt="Apache-2.0 Licence" /></a>
</p>

</div>

> [!NOTE]
> **Development Maturity & Transparency (`v0.1.0-alpha`, Apache-2.0):** ForensicNexus Phases 0–6 core services, cryptographic custody ledger, offline manifest & report verifiers, bounded-memory S3 Object Lock vault, pure-Python forensic adapters, local-first AI governance gateway, and Next.js 16.5.1 investigator UI are verified in both local tests (`31 passed, 2 skipped` + 4 reproducible lab investigations: Cases 01, 02, 04, 05) and live GitHub Actions CI (`PostgreSQL 16 FORCE RLS` with 10 adversarial checks, `RustFS 1.0.7-glibc` S3 Object Lock `403` deletion block, `--network=none --read-only` sandbox with 3x YARA & Sleuth Kit `fls`, Playwright Chromium E2E, Next.js 16.5.1 build with `0` npm audit vulnerabilities, and MkDocs strict build). AWS S3/MinIO live compatibility, external NIST CFReDS/Digital Corpora reference datasets, live Ollama model inference, Case 03 Volatility 3 memory forensics, and independent human security/DPO/DFIR sign-off remain pending. **Not production-ready; no forensic accreditation or legal admissibility is claimed.**

---

## Overview

**ForensicNexus** is an open-source DFIR workspace engineered around cryptographic integrity, strict multi-tenant case isolation, reproducible artefact provenance, and human-verified forensic reporting.

### Why ForensicNexus Exists
Modern incident response frequently fragments evidence across ad-hoc file shares, mutable spreadsheets, unpinned parser scripts, and unverified LLM chat windows. ForensicNexus replaces that fragility with a single verifiable workflow:

- **Evidence-First Storage:** Original evidence streams into quarantine, is independently hashed (SHA-256) and byte-counted server-side, and is promoted to immutable WORM retention before any examiner or parser can access it.
- **Independently Verifiable Chain of Custody:** Every custody action is canonicalised using **RFC 8785 (JCS)**, hash-chained from genesis (`0` &times; 64), signed with **Ed25519**, anchored to external signed checkpoints, and verifiable completely offline via [tools/verify_manifest.py](tools/verify_manifest.py).
- **Deny-by-Default Case Isolation:** Cross-case access returns `404 Not Found` even with a known UUID, backed by membership-aware PostgreSQL `FORCE ROW LEVEL SECURITY` using a non-owner `app_runtime` role.
- **Strict Separation of Duties:** Findings must cite verified case artefacts; authors cannot approve their own findings; reports include only independently approved findings and are signed with Ed25519; legal holds and dual approval govern evidence disposition.
- **Local-First Hybrid AI:** External cloud AI is disabled globally (`CLOUD_AI_ENABLED=false`) and per case by default. AI outputs are strictly `draft_unverified`, require case-scoped citations, scan for embedded prompt injections, apply PII/secret redaction previews, and hold zero write, execution, or approval permissions.

---

## Platform Capabilities

Every capability below is classified strictly by its verified repository status:

| Domain | Capability | Status | Implementation & Documentation |
|---|---|---|---|
| **Case Management** | Multi-tenant cases, written authority, scope, retention, 5 RBAC roles | **Available** | [cases.py](services/api/app/routes/cases.py) &middot; [API_CONTRACTS.md](API_CONTRACTS.md) |
| **Evidence Acquisition** | Two-phase reserve &rarr; streaming quarantine upload &rarr; reconciliation | **Available** | [evidence.py](services/api/app/routes/evidence.py) &middot; [worker.py](services/worker/worker.py) |
| **Evidence Preservation** | `S3ObjectLockVault` (bounded-memory multipart, `COMPLIANCE` retention, legal holds, SSE) + `LocalDevVault` (dev/offline only; `0444` is **not** true WORM) | **Available** (Live-verified on RustFS `1.0.7-glibc` in CI; AWS S3/MinIO live tests pending) | [vault.py](services/api/app/vault.py) &middot; [OBJECT_LOCK_VALIDATION.md](docs/validation/OBJECT_LOCK_VALIDATION.md) |
| **Chain of Custody** | RFC 8785 JCS, SHA-256 chain, Ed25519 signing, offer/accept transfers, external checkpoints, offline CLI verifier | **Available** | [custody.py](services/api/app/custody.py) &middot; [verify_manifest.py](tools/verify_manifest.py) &middot; [CHAIN_OF_CUSTODY.md](CHAIN_OF_CUSTODY.md) |
| **Windows Forensics** | EVTX XML/JSONL (`windows.evtx`), LNK & Recycle Bin `$I` (`windows.artefacts`), binary `ElfFile` check | **Available** (Synthetic lab verified) / **Blocked** (`python-evtx` binary records) | [evtx_adapter.py](services/worker/adapters/evtx_adapter.py) &middot; [windows_artefacts_adapter.py](services/worker/adapters/windows_artefacts_adapter.py) |
| **File & Archive Inspection** | Magic detection, Shannon entropy, safe ZIP inspection (path-traversal & zip-bomb guard) | **Available** | [file_metadata_adapter.py](services/worker/adapters/file_metadata_adapter.py) |
| **Disk Forensics** | Allowlisted Sleuth Kit (`fls`) & `libewf` (`ewfinfo`) CLI adapters | **Available** (3x Sleuth Kit `fls` validated in Linux CI sandbox; `ewfinfo`/NIST CFReDS pending) | [registry.py](services/worker/adapters/registry.py) &middot; [CASE_02_DISK_FORENSICS.md](docs/case-studies/CASE_02_DISK_FORENSICS.md) |
| **Memory Forensics** | Allowlisted Volatility 3 (`vol`) CLI adapter | **Blocked** (Binary & symbols unvalidated on host) | [registry.py](services/worker/adapters/registry.py) &middot; [METHOD_REGISTER.md](docs/METHOD_REGISTER.md) |
| **Linux / macOS Forensics** | Allowlisted Dissect (`target-query`) & Plaso (`log2timeline.py`) adapters | **Blocked** (Binaries unvalidated on host) | [registry.py](services/worker/adapters/registry.py) |
| **Network Forensics** | Pure-Python libpcap packet metadata parser; allowlisted Zeek & TShark CLI adapters | **Available** (libpcap) / **Blocked** (Zeek/TShark binaries) | [cloud_network_malware_mobile_adapters.py](services/worker/adapters/cloud_network_malware_mobile_adapters.py) |
| **Cloud Forensics** | Read-only authorised export normalisers for AWS CloudTrail, Azure Activity, GCP Audit JSON/JSONL | **Available** (Imported exports) | [cloud_network_malware_mobile_adapters.py](services/worker/adapters/cloud_network_malware_mobile_adapters.py) |
| **Identity Forensics** | OIDC JWT auth, actor-to-resource graph extraction from EVTX & Cloud Audit logs | **Available** | [auth.py](services/api/app/auth.py) &middot; [graph.py](services/api/app/routes/graph.py) |
| **Email Forensics** | RFC 5322 `.eml` header, date, and attachment SHA-256 parser | **Available** | [cloud_network_malware_mobile_adapters.py](services/worker/adapters/cloud_network_malware_mobile_adapters.py) |
| **Browser Forensics** | Read-only Chromium & Firefox SQLite history/downloads adapter (`mode=ro&immutable=1`) | **Available** (Lab-verified in Case 01) | [browser_adapter.py](services/worker/adapters/browser_adapter.py) &middot; [CASE_01_WINDOWS_ENDPOINT_LAB.md](docs/case-studies/CASE_01_WINDOWS_ENDPOINT_LAB.md) |
| **Mobile & OT/ICS Forensics** | Imported authorised logical mobile backup JSON & OT/ICS CSV log normalisers (no live unlocking/polling) | **Available** (Imported exports only) | [cloud_network_malware_mobile_adapters.py](services/worker/adapters/cloud_network_malware_mobile_adapters.py) |
| **Malware Static Analysis** | Zero-execution PE/ELF header, entropy, and IOC extractor; allowlisted YARA & `capa` CLI adapters | **Available** (Static PE/ELF) / **Blocked** (YARA/capa binaries) | [cloud_network_malware_mobile_adapters.py](services/worker/adapters/cloud_network_malware_mobile_adapters.py) |
| **Timeline Reconstruction** | Strict ISO-8601 normalisation preserving original time, nullable UTC, and explicit missing-timezone uncertainty | **Available** | [base.py](services/worker/adapters/base.py) &middot; [analysis.py](services/api/app/routes/analysis.py) |
| **Knowledge Graph** | Case-scoped entity nodes & provenance-cited edges (`observed`/`inferred`) with accessible UI table | **Available** | [graph.py](services/api/app/routes/graph.py) |
| **Threat Intelligence** | Local IOC extraction; external CTI feed enrichment connectors | **Experimental** (Local IOC) / **Planned** (CTI feeds) | [ROADMAP.md](ROADMAP.md) |
| **AI Investigation Assistant** | Local-first grounded draft synthesis, case isolation, prompt-injection scan, PII/secret redaction, abstention, cloud egress block | **Available** (Extractive grounded) / **Experimental** (Ollama wiring) | [ai.py](services/api/app/routes/ai.py) &middot; [AI_GOVERNANCE.md](AI_GOVERNANCE.md) |
| **Forensic Reporting** | Independent peer review (`reviewer != author`), multi-page PDF 1.4, Unicode OOXML DOCX, HTML, Markdown, JSON, Ed25519 `export_binding`, offline verifier (`--document`) | **Available** | [report_exporters.py](services/api/app/report_exporters.py) &middot; [verify_report.py](tools/verify_report.py) |
| **Method Validation** | Versioned method register, 3x determinism tests, explicit `tool_unavailable` handling | **Available** (Framework) / **In development** (External datasets) | [METHOD_REGISTER.md](docs/METHOD_REGISTER.md) |
| **Audit Logging** | Append-only `audit_logs` and `ai_audit_logs` with PostgreSQL `BEFORE UPDATE OR DELETE` triggers | **Available** | [002_rls_and_governance.sql](database/migrations/002_rls_and_governance.sql) |
| **Multi-Tenancy** | Tenant/case-scoped tables with `FORCE ROW LEVEL SECURITY` and `404` non-member masking | **Available** (Live PostgreSQL 16 10-check adversarial suite verified in CI) | [test_postgres_rls.py](tests/test_postgres_rls.py) &middot; [POSTGRESQL_SECURITY_RESULTS.md](docs/validation/POSTGRESQL_SECURITY_RESULTS.md) |
| **Hybrid & Air-Gap Deployment** | Docker Compose stack, offline verifier, SBOM generator, restore drill script | **Available** (Configs/Scripts) / **Blocked** (Live Docker run on this host) | [docker-compose.yml](infra/docker-compose.yml) &middot; [DEPLOYMENT.md](DEPLOYMENT.md) |

---

## Application Showcase

The Next.js 16.5.1 investigator interface (`apps/web`) implements the dark graphite workspace defined in [DESIGN.md](DESIGN.md) with live API calls (zero hardcoded metrics), accessible tables, and safe text/hex previews.

> [!IMPORTANT]
> Genuine application screenshots are captured via Playwright (`scripts/documentation/capture_screenshots.py`) against an authorised demonstration instance. Because Playwright and Docker are not installed on the current build host, **no screenshots have been fabricated**. See [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md) for the complete 22-screen catalogue and capture instructions.

---

## System Architecture

```mermaid
flowchart TB
    subgraph ClientBoundary["Client Trust Boundary"]
        Web["Next.js 16.5.1 Investigator UI (Implemented)"]
        CLI["Offline Manifest Verifier CLI (Implemented)"]
    end

    subgraph ControlPlane["Control Plane Trust Boundary"]
        API["FastAPI Modular Monolith (Implemented)"]
        Auth["OIDC JWT + RBAC + 404 Masking (Implemented)"]
        Custody["RFC 8785 JCS + Ed25519 Ledger (Implemented)"]
        AIGW["Local-First AI Gateway + Redaction (Implemented)"]
    end

    subgraph DataBoundary["Authoritative Data & Storage Boundary"]
        PG["PostgreSQL 16 + FORCE RLS + Outbox (Implemented)"]
        Vault["Immutable WORM Vault / S3 Object Lock"]
        Checkpoints["External Signed Custody Checkpoints (Implemented)"]
    end

    subgraph WorkerBoundary["Isolated Worker Boundary (No Network, Read-Only Root)"]
        Worker["Outbox & Analysis Worker (Implemented)"]
        Adapters["Allowlisted Adapters (EVTX, Metadata, Cloud, PCAP/EML, Static PE, Mobile/OT)"]
        ExtTools["External CLI Wrappers (TSK, Vol3, Plaso, Dissect, Zeek, TShark, YARA, capa)"]
    end

    subgraph Proposed["Optional / Proposed Projections"]
        OpenSearch["OpenSearch Projection (Proposed)"]
        Neo4j["Neo4j Projection (Proposed)"]
        Ollama["Local Ollama / Approved Cloud AI (Policy-Gated)"]
    end

    Web --> API
    API --> Auth
    API --> Custody
    API --> AIGW
    API --> PG
    API --> Vault
    PG --> Worker
    Worker --> Adapters
    Worker --> ExtTools
    Worker -.->|Read-Only| Vault
    Worker --> Checkpoints
    Worker --> PG
    AIGW -.->|Bounded Case Excerpts Only| Ollama
    PG -.-> OpenSearch
    PG -.-> Neo4j
    CLI -.-> Checkpoints
```

Full C4 context, sequence, ERD, trust-boundary, and deployment diagrams are available in [ARCHITECTURE.md](ARCHITECTURE.md) and [`docs/assets/diagrams/`](docs/assets/diagrams/).

---

## Investigation Workflow

```mermaid
flowchart TD
    Start["Written Authorisation & Scope"] --> Acquire["Reserve Evidence & Upload Session"]
    Acquire --> Stream["Stream Bytes to Quarantine (SHA-256)"]
    Stream --> Verify{"Hash & Size Match?"}
    Verify -->|No| Quarantine["Quarantine (409) & Custody Alert"]
    Verify -->|Yes| Lock["Apply WORM Retention & Record Version"]
    Lock --> Custody["Commit Verified State, Ed25519 Custody & Outbox"]
    Custody --> Method{"Allowlisted Method?"}
    Method -->|No| RejectMethod["Reject (422) or Visible tool_unavailable"]
    Method -->|Yes| Worker["Isolated Worker (Re-Verify SHA-256)"]
    Worker --> Normalise["Append-Only Artefacts, UTC/Original Timeline & Graph"]
    Normalise --> Finding["Examiner Drafts Cited Finding"]
    Finding --> Review{"Reviewer != Author?"}
    Review -->|Same Author| BlockSelf["Block Self-Approval (409)"]
    Review -->|Approved| Report["Owner Generates Ed25519-Signed Report"]
    Report --> Hold{"Legal Hold or Active Retention?"}
    Hold -->|Yes| BlockDispose["Block Disposition (409)"]
    Hold -->|No| Dispose["Dual-Approved Disposition & Storage Confirmation"]
```

---

## Quick Start

### System Requirements
- **Minimum local dev:** Python 3.12+, Node.js 22+, 4 CPU cores, 8 GB RAM, 20 GB free disk.
- **Authorised lab / Docker Compose (proposed reference host):** 8 CPU cores, 32 GB RAM, 200 GB free disk, Docker Engine & Compose v2.

### 1. Local Verified Development & Test Execution (Tested on Windows 11 / Python 3.12 / Node 26)
```bash
# Install Python dependencies
pip install -r services/api/requirements.txt

# Run automated test suite (15 passed locally; 1 live PostgreSQL RLS test skipped without PG)
python -m pytest tests -v

# Run static security, SBOM & hygiene readiness audit
python tools/verify_readiness.py

# Start FastAPI control plane (local dev_local_jwks mode)
uvicorn app.main:app --app-dir services/api --host 127.0.0.1 --port 8000

# In a second terminal, start the isolated worker
python services/worker/worker.py

# In a third terminal, install and start the Next.js 16.5.1 investigator UI
cd apps/web
npm install --no-audit --no-fund
npm run dev
```
Health check: `GET http://127.0.0.1:8000/healthz` and `GET http://127.0.0.1:8000/readyz`.

### 2. Full Docker Compose Stack (Proposed — Requires Docker Host)
```bash
cp .env.example .env
# Edit .env with local development credentials
docker compose -f infra/docker-compose.yml up --build
```
To run the automated PostgreSQL 16 live RLS verification and isolated `Dockerfile.forensics` container check on a Docker host:
```bash
bash infra/scripts/run_live_verification.sh
```

---

## Repository Structure

```text
ForensicNexus/
├── apps/web/                 # Next.js 16.5.1 + TypeScript strict investigator UI
├── contracts/openapi.json    # Typed OpenAPI 3.1 API specification
├── database/migrations/      # PostgreSQL 16 migrations (001–003) with FORCE RLS & append-only triggers
├── docs/                     # Structured documentation, ADRs, audits, diagrams, SBOM, readiness checklist
├── infra/                    # Docker Compose stack & live verification scripts
├── scripts/documentation/    # Screenshot capture (Playwright) & asset/link validation automation
├── services/api/             # FastAPI control plane, OIDC/RBAC, WORM vault, Ed25519 custody, AI gateway
├── services/worker/          # Outbox worker, upload reconciler, allowlisted forensic adapters, Dockerfiles
├── tests/                    # Unit, API integration, adversarial AI, restore drill, and live PG RLS tests
└── tools/                    # Offline manifest verifier, CycloneDX SBOM generator, restore drill, readiness audit
```

---

## Documentation Index

- **Portal & Guides:** [docs/README.md](docs/README.md) &middot; [Quick Start](docs/getting-started/QUICK_START.md) &middot; [FAQ](docs/FAQ.md) &middot; [Troubleshooting](docs/TROUBLESHOOTING.md) &middot; [Glossary](docs/GLOSSARY.md)
- **Specifications:** [PRD.md](PRD.md) &middot; [ARCHITECTURE.md](ARCHITECTURE.md) &middot; [DESIGN.md](DESIGN.md) &middot; [API_CONTRACTS.md](API_CONTRACTS.md) &middot; [EVIDENCE_SCHEMA.md](EVIDENCE_SCHEMA.md)
- **Forensics & Integrity:** [FORENSIC_METHODOLOGY.md](FORENSIC_METHODOLOGY.md) &middot; [CHAIN_OF_CUSTODY.md](CHAIN_OF_CUSTODY.md) &middot; [METHOD_REGISTER.md](docs/METHOD_REGISTER.md) &middot; [LAB_SETUP.md](LAB_SETUP.md)
- **Security & Governance:** [SECURITY.md](SECURITY.md) &middot; [AI_GOVERNANCE.md](AI_GOVERNANCE.md) &middot; [THREAT_MODEL.md](docs/THREAT_MODEL.md) &middot; [PRODUCTION_READINESS_CHECKLIST.md](docs/PRODUCTION_READINESS_CHECKLIST.md)
- **Operations & Quality:** [DEPLOYMENT.md](DEPLOYMENT.md) &middot; [TESTING.md](TESTING.md) &middot; [RECOVERY_PROCEDURE.md](docs/RECOVERY_PROCEDURE.md) &middot; [TEST_TRACEABILITY.md](docs/TEST_TRACEABILITY.md)
- **Open-Source Governance:** [CONTRIBUTING.md](CONTRIBUTING.md) &middot; [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) &middot; [GOVERNANCE.md](GOVERNANCE.md) &middot; [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

---

## Security & Responsible Disclosure

Please do **not** report security vulnerabilities through public GitHub issues. Follow the private disclosure instructions in [SECURITY.md](SECURITY.md).

## Licence & Third-Party Notices

Original ForensicNexus source code is licensed under the **[Apache License 2.0](LICENSE)** (see [NOTICE](NOTICE)). Third-party runtime dependencies and isolated forensic engine licences (including GPL/AGPL CLI isolation boundaries) are documented in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [docs/DEPENDENCY_LICENCE_MATRIX.md](docs/DEPENDENCY_LICENCE_MATRIX.md).
