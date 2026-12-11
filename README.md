<div align="center">

<img src="docs/assets/branding/forensicnexus-banner.svg" alt="ForensicNexus — Acquire. Preserve. Analyse. Reconstruct. Prove." width="100%" />

<h1>ForensicNexus</h1>

<p><strong>Digital Forensics &amp; Incident Response (DFIR) Platform &middot; <code>v0.1.0-alpha</code></strong></p>

<p>
  <strong>Acquire. Preserve. Analyse. Reconstruct. Prove.</strong><br />
  <em>Evidence Before Intelligence. Verification Before Conclusion.</em>
</p>

<p>
  ForensicNexus is a free, open-source, evidence-first Digital Forensics and Incident Response platform engineered to support cryptographic evidence preservation, reproducible forensic examination, investigation timeline reconstruction, secure case collaboration, and independently verifiable forensic reporting.
</p>

<p>
  <a href="https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/workflows/ci.yml"><img src="https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/workflows/ci.yml/badge.svg" alt="ForensicNexus CI" /></a>
  <a href="https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/workflows/documentation.yml"><img src="https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/workflows/documentation.yml/badge.svg" alt="Documentation QA" /></a>
  <a href="https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/workflows/forensic-validation.yml"><img src="https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/workflows/forensic-validation.yml/badge.svg" alt="Live Lab Validation" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/Licence-Apache--2.0-0F766E?style=flat-square" alt="Apache License 2.0" /></a>
  <a href="https://github.com/AnandBinuArjun/FORENSIC-NEXUS/tags"><img src="https://img.shields.io/badge/Tag-v0.1.0--alpha-2563EB?style=flat-square" alt="v0.1.0-alpha" /></a>
  <img src="https://img.shields.io/badge/Python-3.12-2563EB?style=flat-square&logo=python&logoColor=white" alt="Python 3.12" />
  <img src="https://img.shields.io/badge/FastAPI-0.165.0-14B8A6?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI 0.165.0" />
  <img src="https://img.shields.io/badge/Next.js-16.5.1-080C14?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 16.5.1" />
  <img src="https://img.shields.io/badge/TypeScript-5.7.3-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.7.3" />
  <img src="https://img.shields.io/badge/PostgreSQL-16%20FORCE%20RLS-1E40AF?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 16 FORCE RLS" />
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker Compose" />
</p>

<p>
  <a href="https://github.com/AnandBinuArjun/FORENSIC-NEXUS/stargazers"><img src="https://img.shields.io/github/stars/AnandBinuArjun/FORENSIC-NEXUS?style=flat-square&color=1E293B" alt="GitHub Stars" /></a>
  <a href="https://github.com/AnandBinuArjun/FORENSIC-NEXUS/network/members"><img src="https://img.shields.io/github/forks/AnandBinuArjun/FORENSIC-NEXUS?style=flat-square&color=1E293B" alt="GitHub Forks" /></a>
  <a href="https://github.com/AnandBinuArjun/FORENSIC-NEXUS/issues"><img src="https://img.shields.io/github/issues/AnandBinuArjun/FORENSIC-NEXUS?style=flat-square&color=1E293B" alt="Open Issues" /></a>
  <a href="https://github.com/AnandBinuArjun/FORENSIC-NEXUS/commits/main"><img src="https://img.shields.io/github/last-commit/AnandBinuArjun/FORENSIC-NEXUS?style=flat-square&color=1E293B" alt="Last Commit" /></a>
</p>

<p>
  <a href="#overview">Overview</a> &middot;
  <a href="#key-features">Features</a> &middot;
  <a href="#application-showcase">Screenshots</a> &middot;
  <a href="#system-architecture">Architecture</a> &middot;
  <a href="#investigation-workflow">Workflow</a> &middot;
  <a href="#quick-start">Quick Start</a> &middot;
  <a href="#documentation-index">Documentation</a> &middot;
  <a href="#forensic-validation">Validation</a> &middot;
  <a href="#security-architecture">Security</a> &middot;
  <a href="#roadmap">Roadmap</a> &middot;
  <a href="#developer--maintainer">Developer</a>
</p>

</div>

---

> [!IMPORTANT]
> **Project Maturity & Transparency (`v0.1.0-alpha` — Not Production-Ready; Git tag `v0.1.0-alpha` exists, no published GitHub Release yet):**
> - **Verified in Local & Live CI (`93ca66f`):** `82 passed, 2 skipped` locally (`0` failures, including `15` release verification tests, `5` PyJWT algorithm-confusion tests, and `6` desktop loopback IPC/Tauri security tests); **all 4 core GitHub Actions workflows passing** ([Main CI 48852951481](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/runs/48852951481) — 7/7 jobs, [Documentation QA 48852951465](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/runs/48852951465), [Supply-Chain Security &amp; SAST 48852951316](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/runs/48852951316) — CodeQL, Bandit, `pip-audit` `0` CVEs across API/Worker/Docs, `npm audit` `0` CVEs, Gitleaks, Trivy, &amp; [Live Lab Validation 48843381524](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/runs/48843381524)) — live PostgreSQL 16 `FORCE ROW LEVEL SECURITY`, live Apache-2.0 **RustFS `1.0.7-glibc`** S3 Object Lock, `--network=none --read-only` forensic sandbox, 4-scenario live Ollama `qwen2.5:3b` smoke test, `PyJWT==2.15.1` (replacing vulnerable `python-jose`), `0` Dependabot alerts, 3-browser Playwright E2E (**Chromium, Firefox, WebKit**), and MkDocs `--strict` portal build (`0` broken links). Staged Release (`48853077536`, `publish_ghcr=false`) and Tauri 2 Desktop CI (`48852951410` — Windows/Linux sidecar packaging passed, Windows NSIS/MSI bundling running) are actively executing on `93ca66f`.
> - **Outstanding Gates ([validation-register.json](docs/validation/validation-register.json)):** Live AWS S3 / MinIO compatibility testing, external NIST CFReDS / Digital Corpora reference datasets, Case 03 Volatility 3 memory forensics (disabled by default in production), 100-scenario multi-model live Ollama benchmark ([datasets/ai_eval/v1.0.0/scenarios.json](datasets/ai_eval/v1.0.0/scenarios.json)), full-platform Linux staging &amp; DR drill (`G-15`, `G-16`), manual WCAG 2.2 AA audit (`G-14`), cryptographic release signing, and independent human security / DPO / DFIR investigator acceptance (`G-11`) remain open. **No forensic laboratory accreditation, formal regulatory certification, or automatic legal admissibility is claimed.**

---

## Overview

**ForensicNexus** is designed for digital forensic investigators, incident response teams, SOC analysts, security engineers, and academic researchers who need verifiable evidence custody and reproducible analysis across local, private cloud, hybrid, and air-gapped environments.

### Evidence-First Discipline
ForensicNexus enforces strict separation between four distinct analytical layers:

1. **Original Evidence:** Immutable raw bytes preserved under SHA-256 verification and S3 Object Lock (`COMPLIANCE` mode) in production (or restricted `LocalDevVault` in development — not compliance WORM); never mounted writable to forensic parsers.
2. **Extracted Artefacts:** Structured records produced by version-pinned, allowlisted adapters carrying exact source locators, tool versions, and run provenance. Unvalidated adapters are disabled by default in production (`403`).
3. **Timeline Observations:** Strict ISO-8601 events preserving original timestamps alongside nullable UTC normalisations and explicit missing-timezone uncertainty flags (never silently coercing ambiguous times to UTC).
4. **Verified Findings &amp; Signed Reports:** Human-authored claims backed by mandatory artefact citations, competing explanations, independent peer review (`reviewer != author`), Ed25519-signed manifests, and offline verification via [tools/verify_manifest.py](tools/verify_manifest.py) and [tools/verify_report.py](tools/verify_report.py).

---

## Project at a Glance

| Verified Metric | Observed Value | Supporting Evidence |
| :--- | :--- | :--- |
| **Automated Python Suite (Local)** | `82 passed, 2 skipped` (`0` failures; includes `15` release, `5` JWT, `6` desktop security tests) | [tests/](tests/) &middot; [validation-register.json](docs/validation/validation-register.json) |
| **Live GitHub Actions CI (`93ca66f`)** | **4 core workflows passing** (`Main CI` 7/7, `Documentation QA`, `Supply-Chain Security &amp; SAST`, `Live Lab Validation`) + `Desktop CI` (`48852951410`) &amp; `Staged Release` (`48853077536`) | [Main CI 48852951481](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/runs/48852951481) &middot; [Security 48852951316](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/runs/48852951316) |
| **Laboratory Investigations** | **4 executed** (Cases 01, 02, 04, 05) &middot; **1 blocked** (Case 03 Memory / Volatility 3 — disabled in production) | [docs/case-studies/](docs/case-studies/) &middot; [PRODUCTION_SUPPORT_MATRIX.md](docs/PRODUCTION_SUPPORT_MATRIX.md) |
| **Benchmarked Evidence Size** | **1,024 MiB (1 GiB)** at `318.03 MiB/s` staging with **`1.01 MiB` peak Python heap** (`O(1)`) | [LARGE_FILE_BENCHMARKS.md](docs/validation/LARGE_FILE_BENCHMARKS.md) |
| **Signed Report Export Formats** | **5 formats** (JSON, Markdown, HTML, multi-page PDF 1.4, Unicode OOXML DOCX) + offline Ed25519 verifier | [report_exporters.py](services/api/app/report_exporters.py) &middot; [verify_report.py](tools/verify_report.py) |
| **Frontend Supply-Chain Hygiene** | `Next.js 16.5.1` &middot; `0` npm audit vulnerabilities &middot; `0` TypeScript errors &middot; `0` `dangerouslySetInnerHTML` | [apps/web/package.json](apps/web/package.json) &middot; [verify_readiness.py](tools/verify_readiness.py) |

---

## Key Features

- **Multi-Tenant Case Management &amp; RBAC:** Written investigation authority, scope, retention schedules, 5 RBAC roles (`owner`, `custodian`, `examiner`, `reviewer`, `auditor`), `Idempotency-Key` enforcement, and `404` non-member masking backed by PostgreSQL 16 `FORCE ROW LEVEL SECURITY`.
- **Two-Phase Streaming Acquisition &amp; Immutable Vault:** Streaming quarantine upload, server-side SHA-256 and byte-size verification, bounded-memory S3 Multipart Upload with Object Lock `COMPLIANCE` retention and legal holds (`S3ObjectLockVault`), plus path-traversal and symlink-hardened `LocalDevVault` for dev/offline labs.
- **Cryptographic Chain of Custody:** RFC 8785 (JCS) canonical JSON, SHA-256 hash chaining from genesis (`0` &times; 64), Ed25519 signatures, offer/accept custody transfers, external signed checkpoints, key rotation/revocation, and offline verification.
- **Isolated Forensic Processing:** Allowlisted, versioned adapters executing with zero `shell=True`, read-only evidence mounts, dropped capabilities, and `--network=none` container isolation (`Dockerfile.forensics`).
- **Multi-Domain Artefact Examination:** Windows EVTX/LNK/Recycle Bin, Chromium &amp; Firefox read-only SQLite browser history, FAT12/Sleuth Kit disk inspection, libpcap &amp; RFC 5322 email parsing, AWS CloudTrail/Azure/GCP cloud audit normalisation, static zero-execution PE/ELF malware inspection, and imported mobile/OT logs.
- **Timeline, Knowledge Graph &amp; Local-First AI:** Strict timezone-preserving timelines, provenance-cited entity graphs, and a local-first AI drafting gateway (`CLOUD_AI_ENABLED=false` by default) with prompt-injection scanning, PII/secret redaction, mandatory citations, and reliable abstention.
- **Independently Verifiable Reporting:** Peer-reviewed findings (`reviewer != author`), multi-page PDF 1.4 and Unicode OOXML DOCX generation, Ed25519-signed `export_binding`, and offline document verification (`tools/verify_report.py --document`).

### Feature Maturity Matrix (Summary)

> Full 26-capability reference with source paths and test links: **[docs/CAPABILITIES.md](docs/CAPABILITIES.md)**

| Domain | Capability | Status | Evidence |
| :--- | :--- | :--- | :--- |
| **Access &amp; Multi-Tenancy** | OIDC JWT, RBAC, PostgreSQL 16 `FORCE RLS` (10 adversarial checks) | **CI validated** | [POSTGRESQL_SECURITY_RESULTS.md](docs/validation/POSTGRESQL_SECURITY_RESULTS.md) |
| **Evidence Storage** | `S3ObjectLockVault` (`COMPLIANCE` + `403` deletion block on RustFS `1.0.7-glibc`) | **CI validated** (AWS S3/MinIO pending) | [OBJECT_LOCK_VALIDATION.md](docs/validation/OBJECT_LOCK_VALIDATION.md) |
| **Custody &amp; Offline Proof** | RFC 8785 JCS, SHA-256 chain, Ed25519 signing, external checkpoints, CLI verifier | **Laboratory validated** | [CRYPTOGRAPHIC_VALIDATION.md](docs/validation/CRYPTOGRAPHIC_VALIDATION.md) |
| **Forensic Sandbox** | `--network=none --read-only` container, 3&times; Sleuth Kit `fls` &amp; YARA | **CI validated** | [SANDBOX_VALIDATION.md](docs/validation/SANDBOX_VALIDATION.md) |
| **Windows &amp; Browser** | EVTX XML/JSONL, LNK, Recycle Bin `$I`, Chromium/Firefox SQLite (`mode=ro`) | **Laboratory validated** (Binary EVTX blocked on `python-evtx`) | [CASE_01_WINDOWS_ENDPOINT_LAB.md](docs/case-studies/CASE_01_WINDOWS_ENDPOINT_LAB.md) |
| **Disk Forensics** | RAW/FAT12 ingestion + Sleuth Kit `fls` | **CI validated** (External NIST CFReDS E01 pending) | [CASE_02_DISK_FORENSICS.md](docs/case-studies/CASE_02_DISK_FORENSICS.md) |
| **Memory Forensics** | Volatility 3 (`memory.volatility3`) adapter | **Blocked** (No `vol` binary/symbols/dump on host) | [CASE_03_MEMORY_FORENSICS.md](docs/case-studies/CASE_03_MEMORY_FORENSICS.md) |
| **Network, Email &amp; Cloud** | libpcap, RFC 5322 `.eml`, AWS CloudTrail, Azure Activity, GCP Audit | **Laboratory validated** (Zeek/TShark binaries pending) | [CASE_04_NETWORK_FORENSICS.md](docs/case-studies/CASE_04_NETWORK_FORENSICS.md) &middot; [CASE_05_CLOUD_FORENSICS.md](docs/case-studies/CASE_05_CLOUD_FORENSICS.md) |
| **AI Assistant** | Case-scoped retrieval, strict scenario gates, 100-scenario dataset v1.0.0, redaction, cloud block | **CI smoke-tested** (100-scenario multi-model live Ollama pending Linux lab) | [AI_EVALUATION_RESULTS.md](docs/validation/AI_EVALUATION_RESULTS.md) |
| **Signed Reports** | JSON, Markdown, HTML, multi-page PDF 1.4, DOCX + `export_binding` verifier | **Laboratory validated** | [test_report_exporters.py](tests/test_report_exporters.py) |
| **Human Sign-Off (`G-11`)** | Independent security, DPO/legal &amp; DFIR investigator UAT | **Independent review pending** | [RELEASE_ACCEPTANCE_CRITERIA.md](docs/RELEASE_ACCEPTANCE_CRITERIA.md) |

---

## Application Showcase

The Next.js `16.5.1` investigator interface (`apps/web`) implements the **NEXUS — Evidence Intelligence Studio** design system ([DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)) with Carbon Dark, Platinum Light, and High-Contrast themes, collapsible sidebar, `Ctrl+K` Command Palette, workspace density toggle, truthful runtime security posture (`GET /api/v1/system/security-posture`), defensive HTTP security headers, and zero `dangerouslySetInnerHTML`. All **15 screenshots** are genuine captures from the live application seeded with authorised synthetic laboratory cases (`LAB-2026-001` &amp; `LAB-2026-002`); SHA-256 provenance is verified automatically by `scripts/documentation/validate_assets.py` against [docs/assets/screenshots/manifest.json](docs/assets/screenshots/manifest.json).

<p align="center">
  <img src="docs/assets/screenshots/03-case-workspace.png" alt="ForensicNexus Three-Panel Investigation Workspace in Carbon Dark with Evidence Tree, Hex/ASCII Explorer, Custody Ledger, and Trust Lens Evidence DNA (1920x1080)" width="100%" />
</p>
<p align="center">
  <em><strong>Three-Panel Investigation Workspace &amp; Trust Lens (Carbon Dark)</strong> — Left Evidence Tree &amp; Forensic Engine status, Central Evidence Dropzone / Hex Stream / <code>CHAIN &amp; SIGS VALID</code> Custody Ledger, and Right <strong>Trust Lens</strong> featuring deterministic <strong>Evidence DNA</strong> &amp; full SHA-256 copy.</em>
</p>

### Carbon Dark &amp; Platinum Light Themes

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/03-case-workspace.png" alt="ForensicNexus Carbon Dark Theme (1920x1080)" width="100%" /><br />
      <sub><strong>Carbon Dark Theme</strong> — Low-glare <code>#090B10</code> canvas with Evidence Mint (<code>#76E6CF</code>), Intelligence Blue (<code>#7096F8</code>), and AI Amethyst (<code>#B5A0F5</code>).</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/09-light-theme.png" alt="ForensicNexus Platinum Light Theme (1920x1080)" width="100%" /><br />
      <sub><strong>Platinum Light Theme</strong> — High-contrast <code>#F4F6F9</code> / <code>#FFFFFF</code> workspace for bright environments, plus built-in High-Contrast mode (WCAG 2.2 AA target).</sub>
    </td>
  </tr>
</table>

### Core Investigation Workspaces

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/02-dashboard.png" alt="ForensicNexus Digital Evidence Command Centre" width="100%" /><br />
      <sub><strong>Digital Evidence Command Centre</strong> — Live OIDC session, <code>API: healthy</code> probe, live KPI tiles, searchable authorised cases, and case creation.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/07-entity-graph.png" alt="ForensicNexus Interactive SVG Entity Intelligence Graph" width="100%" /><br />
      <sub><strong>Interactive Entity Intelligence Graph</strong> — Zoomable SVG relationship canvas with clickable node filtering paired with an accessible provenance table.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/05-investigation-timeline.png" alt="ForensicNexus Interactive Chronological Timeline" width="100%" /><br />
      <sub><strong>Temporal Intelligence Timeline</strong> — Chronological event spine with strict ISO-8601 UTC/Original toggle and explicit timezone uncertainty badges.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/06-findings-reports.png" alt="ForensicNexus Cited Findings, Peer Review, and Signed Reports" width="100%" /><br />
      <sub><strong>Cited Findings &amp; Signed Reports</strong> — Separation of duties (<code>lab_investigator / lab_reviewer</code>) and Ed25519-signed report certificates.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/12-custody-ledger.png" alt="ForensicNexus Connected Cryptographic Custody Ledger" width="100%" /><br />
      <sub><strong>Cryptographic Custody Ledger</strong> — Connected RFC 8785 JCS + SHA-256 hash chain, Ed25519 signatures, external checkpoints, and dual-owner legal holds.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/14-forensic-studios.png" alt="ForensicNexus Specialist Forensic Studios and Method Validation Register" width="100%" /><br />
      <sub><strong>Specialist Forensic Studios</strong> — Live <code>GET /api/v1/methods</code> validation register explicitly disclosing validated, unvalidated, and blocked engines.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/15-system-health.png" alt="ForensicNexus System Health and Truthful Runtime Security Posture" width="100%" /><br />
      <sub><strong>System Health &amp; Security Posture</strong> — Live <code>/healthz</code>, <code>/readyz</code>, and <code>GET /api/v1/system/security-posture</code> telemetry with explicit <code>LocalDevVault</code> disclosure.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/10-command-palette.png" alt="ForensicNexus Command Palette (Ctrl+K)" width="100%" /><br />
      <sub><strong>Keyboard Command Palette (<code>Ctrl+K</code>)</strong> — Instant keyboard navigation, authorised case search, Carbon Dark / Platinum Light / High-Contrast theme switching, and workspace controls.</sub>
    </td>
  </tr>
</table>

> View all **15 genuine screenshots** (including OIDC Sign-In, Jobs &amp; Runs, Nexus Copilot, Case Admin RBAC/Audit, Platinum Light theme, and `390 × 844` mobile layout with zero horizontal overflow) in **[docs/SCREENSHOTS.md](docs/SCREENSHOTS.md)**.

---

## System Architecture

<p align="center">
  <img src="docs/assets/diagrams/platform-architecture.svg" alt="ForensicNexus Four-Zone Trust Boundary Architecture" width="100%" />
</p>

```mermaid
flowchart TB
    subgraph Client["1. Client Trust Boundary"]
        UI["Next.js 16.5.1 Investigator UI (Implemented)"]
        CLI["Offline Manifest & Report Verifiers (Implemented)"]
    end

    subgraph Control["2. Control Plane Trust Boundary"]
        API["FastAPI Modular Monolith (Implemented)"]
        Auth["OIDC JWT + RBAC + 404 Masking (Implemented)"]
        Custody["RFC 8785 JCS + Ed25519 Ledger (Implemented)"]
        AIGW["Local-First AI Gateway + Redaction (Implemented)"]
        Ollama["Local Ollama Runtime (CI 4-Scenario Smoke / 100-Scenario Eval Pending)"]
    end

    subgraph Data["3. Authoritative Data & Storage Boundary"]
        PG["PostgreSQL 16 + FORCE RLS + Outbox (CI Validated)"]
        Vault["S3 Object Lock / RustFS COMPLIANCE (CI Validated)"]
        CP["External Signed Custody Checkpoints (Implemented)"]
    end

    subgraph Sandbox["4. Untrusted Forensic Parser Boundary (--network=none)"]
        Worker["Trusted Outbox Orchestrator (Implemented)"]
        Container["Isolated Read-Only Parser Sandbox (CI Validated)"]
        Adapters["Allowlisted DFIR Adapters (TSK, YARA, EVTX, Browser, Cloud, PCAP)"]
    end

    UI --> Auth --> API
    API --> PG
    API --> Vault
    API --> Custody --> CP
    API --> AIGW -.-> Ollama
    PG --> Worker --> Container --> Adapters
    Vault -.->|Read-Only Mount / Scoped GET| Container
    CLI -.->|Offline Verification| CP
```

---

## Investigation Workflow

```mermaid
flowchart LR
    A[Case Creation & Written Authority] --> B[Two-Phase Evidence Reserve]
    B --> C[Streaming Quarantine Upload]
    C --> D{Server-Side SHA-256 & Size Match?}
    D -- No --> E[Quarantine Rejection & Audit Log]
    D -- Yes --> F[Promote to Object Lock WORM Vault]
    F --> G[Signed Custody Event & Checkpoint]
    G --> H{Authorised Member & Allowlisted Method?}
    H -- No --> I[404/403 Denied]
    H -- Yes --> J[Isolated --network=none Parser Sandbox]
    J --> K{Parser Succeeded & Schema Valid?}
    K -- No --> L[Explicit Failed / Tool Unavailable Record]
    K -- Yes --> M[Artefact Provenance + Timeline + Graph]
    M --> N[Cited Finding Creation]
    N --> O{Independent Reviewer != Author?}
    O -- Rejected / Same User --> P[403 / Returned to Draft]
    O -- Approved --> Q[Signed PDF/DOCX/JSON Report + Export Binding]
    Q --> R[Offline CLI Verification]
```

---

## Supported Evidence Formats

| Extension / Format | Category | Processing Engine / Adapter | Validation Status | Known Limitations |
| :--- | :--- | :--- | :--- | :--- |
| `.dd`, `.raw`, `.img` | Disk Image | `file.metadata` + `disk.tsk_fls` (Sleuth Kit) | **CI validated** (FAT12) | Multi-GB NIST CFReDS NTFS/E01 reference pending |
| `.e01` | Disk Image | `disk.libewf_info` (`ewfinfo`) | **Implemented / Blocked** | Requires `libewf` binary &amp; E01 reference dataset |
| `.evtx`, `.xml`, `.jsonl` | Windows Logs | `windows.evtx` | **Laboratory validated** (XML/JSONL) | Binary `ElfFile` records require `python-evtx` |
| `.lnk`, `$I*` | Windows Artefacts | `windows.artefacts` | **Laboratory validated** | Synthetic fixture validated; Prefetch/SRUM planned |
| `.sqlite` (`History`, `places.sqlite`) | Browser | `browser.sqlite` (`mode=ro&immutable=1`) | **Laboratory validated** | Chromium &amp; Firefox history/downloads; Safari planned |
| `.pcap`, `.pcapng` | Network | `network.pcap_email` + `network.zeek` / `network.tshark` | **Laboratory validated** (libpcap) | Deep protocol dissection requires Zeek/TShark container |
| `.eml` | Email | `network.pcap_email` | **Laboratory validated** | RFC 5322 headers/body/attachment hashes; MSG/PST planned |
| `.json`, `.jsonl` | Cloud Audit | `cloud.audit` (AWS CloudTrail, Azure Activity, GCP Audit) | **Laboratory validated** | Authorised offline exports only |
| `.exe`, `.dll`, `.elf` | Static Malware | `malware.static` + `malware.yara` / `malware.capa` | **CI validated** (YARA 3&times;) | Zero execution; `capa` binary pending |
| `.zip` | Archives | `file.metadata` | **Unit-tested** | Path traversal (`..`) and zip-bomb guarded |
| `.raw`, `.lime`, `.dmp` | Memory | `memory.volatility3` | **Blocked** | Requires Volatility 3 (`vol`) + OS symbol tables |
| `.json`, `.csv` | Mobile &amp; OT/ICS | `mobile_ot.import` | **Unit-tested** | Authorised imported exports only (no live polling/unlocking) |

---

## Forensic Engine Integrations

| Engine | Adapter ID | Integration State | Validation Level | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **The Sleuth Kit (`fls`)** | `disk.tsk_fls` | Implemented (`Dockerfile.forensics`) | **CI validated** (3&times; FAT12) | External NTFS/E01 ground-truth dataset pending |
| **YARA** | `malware.yara` | Implemented (`Dockerfile.forensics`) | **CI validated** (3&times; ruleset) | Static signature matching only |
| **libewf (`ewfinfo`)** | `disk.libewf_info` | Implemented (allowlisted CLI) | **Blocked** | Reference E01 validation pending |
| **Volatility 3 (`vol`)** | `memory.volatility3` | Implemented (allowlisted CLI) | **Blocked** | Requires Linux lab with `vol` &amp; ISF symbols |
| **Zeek / TShark** | `network.zeek`, `network.tshark` | Implemented (allowlisted CLI) | **Blocked** | External PCAP reference validation pending |
| **Plaso / Dissect / capa** | `timeline.plaso`, `host.dissect`, `malware.capa` | Implemented (allowlisted CLI) | **Blocked** | Container &amp; reference dataset validation pending |
| **Pure-Python Adapters** | `file.metadata`, `windows.evtx`, `windows.artefacts`, `browser.sqlite`, `cloud.audit`, `network.pcap_email`, `malware.static`, `mobile_ot.import` | Implemented | **Laboratory validated** | Deterministic synthetic fixtures verified locally &amp; in CI |

---

## Technology Stack

| Layer | Technologies &amp; Verified Versions | Manifest / Source |
| :--- | :--- | :--- |
| **Frontend** | Next.js `16.5.1`, React `19.0.0`, TypeScript `5.7.3` | [apps/web/package.json](apps/web/package.json) |
| **Backend API** | Python `3.12`, FastAPI `0.165.0`, Uvicorn `0.54.0`, Pydantic `2.14.4` | [services/api/requirements.txt](services/api/requirements.txt) |
| **Database** | PostgreSQL `16` (`FORCE ROW LEVEL SECURITY`), SQLAlchemy `2.1.9`, `asyncpg 0.32.0`, Alembic `1.20.1` | [database/migrations/](database/migrations/) |
| **Evidence Storage** | S3 Object Lock (`COMPLIANCE`, Apache-2.0 RustFS `1.0.7-glibc` in CI) + `LocalDevVault` | [vault.py](services/api/app/vault.py) |
| **Auth &amp; Crypto** | OIDC JWT (`python-jose 3.5.0`), Ed25519 + SHA-256 (`cryptography 50.0.2`), RFC 8785 JCS | [auth.py](services/api/app/auth.py) &middot; [crypto.py](services/api/app/crypto.py) |
| **Testing &amp; Docs** | `pytest 9.2.0`, Playwright Chromium E2E, MkDocs Material (`--strict`), CycloneDX 1.5 SBOM | [.github/workflows/](.github/workflows/) &middot; [mkdocs.yml](mkdocs.yml) |

---

## Quick Start

### 1. Local Development (Windows / Linux — Tested)
```bash
git clone https://github.com/AnandBinuArjun/FORENSIC-NEXUS.git
cd FORENSIC-NEXUS

# Install backend dependencies and run verification suite
pip install -r services/api/requirements.txt
python -m pytest tests -v

# Start API (dev_local_jwks mode — development only)
uvicorn app.main:app --app-dir services/api --host 127.0.0.1 --port 8000

# In a second terminal, start the frontend
cd apps/web
npm install --no-audit --no-fund
npm run dev
```

### 2. Run Reproducible Laboratory Investigations &amp; Offline Verifiers (Tested)
```bash
python tools/run_lab_investigation_01.py   # Windows Endpoint (EVTX, Browser, LNK, Recycle Bin)
python tools/run_lab_investigation_02.py   # Disk Forensics (FAT12 RAW + Sleuth Kit check)
python tools/run_lab_investigation_04.py   # Network & Email (libpcap + RFC 5322 EML)
python tools/run_lab_investigation_05.py   # Cloud Account (AWS CloudTrail + Azure Activity)
python tools/verify_readiness.py           # Static security & hygiene audit
```

### 3. Docker Laboratory Stack (Requires Docker Host)
```bash
cp infra/.env.production.example .env
# Replace all placeholder secrets before starting production compose
docker compose -f infra/docker-compose.dev.yml up --build
```
> Production Compose ([infra/docker-compose.prod.yml](infra/docker-compose.prod.yml)) fails closed if development authentication, placeholder secrets, or local filesystem storage are configured.

---

## Deployment Options

- **Local Development:** SQLite/PostgreSQL + `LocalDevVault` (`0444` — **not** true WORM) + `dev_local_jwks`.
- **Docker Laboratory:** [infra/docker-compose.dev.yml](infra/docker-compose.dev.yml) + isolated [infra/docker-compose.forensics.yml](infra/docker-compose.forensics.yml).
- **Private Cloud / Hybrid / Air-Gapped:** [infra/docker-compose.prod.yml](infra/docker-compose.prod.yml) with TLS ingress, production OIDC, PostgreSQL 16 `FORCE RLS`, S3 Object Lock (`COMPLIANCE`), and `CLOUD_AI_ENABLED=false` (full multi-container production deployment drill pending a dedicated Linux host; see [DEPLOYMENT.md](DEPLOYMENT.md)).

---

## Laboratory Investigations

| Case | Domain | Dataset Provenance | Observed Result | Reproduction |
| :--- | :--- | :--- | :--- | :--- |
| **[Case 01](docs/case-studies/CASE_01_WINDOWS_ENDPOINT_LAB.md)** | Windows Endpoint | Synthetic fixtures (4 files) | 5 artefacts, 6 timeline events, offline custody &amp; signed PDF **PASSED** | `python tools/run_lab_investigation_01.py` |
| **[Case 02](docs/case-studies/CASE_02_DISK_FORENSICS.md)** | Disk Forensics | Synthetic 64 KiB FAT12 RAW | `file.metadata` **PASSED**; `fls` blocked on Windows, 3&times; **PASSED** in Linux CI; PDF/DOCX verified | `python tools/run_lab_investigation_02.py` |
| **[Case 03](docs/case-studies/CASE_03_MEMORY_FORENSICS.md)** | Memory Forensics | Requires authorised dump | **BLOCKED** (`vol` binary &amp; reference dump absent; 0 fabricated results) | `python tools/run_lab_investigation_03.py --image <path>` |
| **[Case 04](docs/case-studies/CASE_04_NETWORK_FORENSICS.md)** | Network &amp; Email | Synthetic libpcap + EML | 4 artefacts, 4 timeline events, offline custody &amp; PDF/DOCX **PASSED** | `python tools/run_lab_investigation_04.py` |
| **[Case 05](docs/case-studies/CASE_05_CLOUD_FORENSICS.md)** | Cloud Account | Synthetic CloudTrail + Azure | 4 artefacts, 4 events, 6 graph nodes / 4 edges, PDF/DOCX **PASSED** | `python tools/run_lab_investigation_05.py` |

> All laboratory cases above use deterministic synthetic fixtures and carry **PENDING** independent human investigator sign-off.

---

## Performance Benchmarks

<p align="center">
  <img src="docs/assets/benchmarks/ingest-throughput.svg" alt="ForensicNexus Measured Local Streaming Ingest Throughput (100 MiB vs 1 GiB)" width="100%" />
</p>

Measured via `tools/benchmark_ingest.py` on Windows 11 AMD64 (8 CPUs, Python `3.12.10`, `LocalDevVault`). Full methodology and limitations in [LARGE_FILE_BENCHMARKS.md](docs/validation/LARGE_FILE_BENCHMARKS.md):

| Evidence Size | Quarantine Stage | Verify &amp; Lock | SHA-256 Re-Hash | Peak Python Heap (`tracemalloc`) |
| :--- | :--- | :--- | :--- | :--- |
| **100 MiB** | `0.291 s` (`343.36 MiB/s`) | `0.430 s` (`232.56 MiB/s`) | `0.341 s` (`293.23 MiB/s`) | **`1.01 MiB`** |
| **1,024 MiB (1 GiB)** | `3.220 s` (`318.03 MiB/s`) | `7.389 s` (`138.59 MiB/s`) | `30.154 s` (`33.96 MiB/s`) | **`1.01 MiB`** |

> Peak Python heap remained flat at **`1.01 MiB`** across a 10&times; file-size increase, confirming `O(1)` streaming memory. Local filesystem timings are distinct from live S3 throughput benchmarks, and 10 GiB / 50 GiB runs remain pending a host with sufficient free storage.

---

## Forensic Validation

ForensicNexus separates code implementation, unit testing, CI execution, laboratory fixture validation, external reference dataset validation, and independent human acceptance. See:
- [docs/METHOD_REGISTER.md](docs/METHOD_REGISTER.md)
- [docs/validation/FORENSIC_ENGINE_VALIDATION.md](docs/validation/FORENSIC_ENGINE_VALIDATION.md)
- [docs/validation/VALIDATION_SUMMARY.md](docs/validation/VALIDATION_SUMMARY.md)
- [docs/validation/DISASTER_RECOVERY_RESULTS.md](docs/validation/DISASTER_RECOVERY_RESULTS.md)

---

## Security Architecture

- **Tenant &amp; Case Isolation:** Non-superuser `app_runtime` PostgreSQL role with `FORCE ROW LEVEL SECURITY`, `404` non-member masking, and 10 adversarial checks passing live in CI.
- **Evidence Integrity:** S3 Object Lock `COMPLIANCE` mode, version-pinned reads, legal holds, and append-only `BEFORE UPDATE OR DELETE` audit triggers.
- **Parser Sandboxing:** Zero `shell=True`, `--network=none`, `--read-only` rootfs, dropped capabilities, and read-only evidence mounts.
- **Responsible Disclosure:** Report vulnerabilities privately via GitHub Security Advisories or email [anandbinuarjun@zohomail.eu](mailto:anandbinuarjun@zohomail.eu). See [SECURITY.md](SECURITY.md) and [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md).

---

## AI Governance

External cloud AI is disabled by default (`CLOUD_AI_ENABLED=false`). The local-first AI gateway enforces case-scoped retrieval, mandatory artefact citations, prompt-injection scanning, PII/secret redaction, abstention on unsupported claims, and `draft_unverified` labelling with zero write, execution, or finding-approval permissions. Guardrails and scenario-level factual/abstention release gates are unit-tested (`tests/test_remediation_hardening.py`), a 4-scenario live Ollama smoke test runs in CI (`48823613721`), and a versioned 100-scenario dataset (`datasets/ai_eval/v1.0.0/scenarios.json`) is ready for multi-model Linux lab evaluation ([AI_GOVERNANCE.md](AI_GOVERNANCE.md) &middot; [AI_EVALUATION_RESULTS.md](docs/validation/AI_EVALUATION_RESULTS.md)).

---

## Reporting &amp; Offline Verification

Exported forensic reports support **JSON**, **Markdown**, **HTML**, **multi-page PDF 1.4**, and **Unicode OOXML DOCX**. Every exported PDF or DOCX is bound to the canonical Ed25519-signed report manifest via `export_binding` and verified completely offline without API or database access:

```bash
python tools/verify_manifest.py --manifest exported_custody_manifest.json --evidence evidence_copy.bin
python tools/verify_report.py --report exported_report.json --document exported_report.pdf
```

---

## Documentation Index

| Area | Key Documents |
| :--- | :--- |
| **Getting Started** | [docs/README.md](docs/README.md) &middot; [Quick Start](docs/getting-started/QUICK_START.md) &middot; [LAB_SETUP.md](LAB_SETUP.md) &middot; [SCREENSHOTS.md](docs/SCREENSHOTS.md) |
| **Specifications** | [PRD.md](PRD.md) &middot; [ARCHITECTURE.md](ARCHITECTURE.md) &middot; [DESIGN.md](DESIGN.md) &middot; [API_CONTRACTS.md](API_CONTRACTS.md) &middot; [EVIDENCE_SCHEMA.md](EVIDENCE_SCHEMA.md) |
| **Forensics &amp; Integrity** | [FORENSIC_METHODOLOGY.md](FORENSIC_METHODOLOGY.md) &middot; [CHAIN_OF_CUSTODY.md](CHAIN_OF_CUSTODY.md) &middot; [CAPABILITIES.md](docs/CAPABILITIES.md) &middot; [METHOD_REGISTER.md](docs/METHOD_REGISTER.md) |
| **Security &amp; AI** | [SECURITY.md](SECURITY.md) &middot; [AI_GOVERNANCE.md](AI_GOVERNANCE.md) &middot; [THREAT_MODEL.md](docs/THREAT_MODEL.md) &middot; [DATA_PROTECTION_AND_RETENTION.md](docs/DATA_PROTECTION_AND_RETENTION.md) |
| **Validation &amp; Release** | [validation-register.json](docs/validation/validation-register.json) &middot; [RELEASE_ACCEPTANCE_CRITERIA.md](docs/RELEASE_ACCEPTANCE_CRITERIA.md) &middot; [RELEASE_READINESS_MATRIX.md](docs/validation/RELEASE_READINESS_MATRIX.md) &middot; [AI_EVALUATION_RESULTS.md](docs/validation/AI_EVALUATION_RESULTS.md) &middot; [INDEPENDENT_REVIEW_PACK.md](docs/audits/INDEPENDENT_REVIEW_PACK.md) &middot; [FINAL_REMEDIATION_REPORT.md](docs/audits/FINAL_REMEDIATION_REPORT.md) |
| **Operations &amp; Governance** | [DEPLOYMENT.md](DEPLOYMENT.md) &middot; [TESTING.md](TESTING.md) &middot; [CONTRIBUTING.md](CONTRIBUTING.md) &middot; [AUTHORS.md](AUTHORS.md) &middot; [CHANGELOG.md](CHANGELOG.md) |

---

## Roadmap

- **Completed (`v0.1.0-alpha`):** Phases 0–6 core platform, live CI PostgreSQL 16 `FORCE RLS`, live CI RustFS S3 Object Lock, `--network=none` sandbox, Playwright CI E2E, Cases 01/02/04/05, multi-page signed PDF/DOCX reports, Apache-2.0 licence.
- **In Progress / Blocked:** External NIST CFReDS &amp; Digital Corpora reference dataset validation, Case 03 Volatility 3 memory forensics, live Ollama inference evaluation, multi-container Linux production deployment drill, and independent human `G-11` review.

See [ROADMAP.md](ROADMAP.md) and [docs/RELEASE_ACCEPTANCE_CRITERIA.md](docs/RELEASE_ACCEPTANCE_CRITERIA.md).

---

## Contributing

Contributions are welcome under the [Apache License 2.0](LICENSE). Please review [CONTRIBUTING.md](CONTRIBUTING.md), [AGENTS.md](AGENTS.md), and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before opening a pull request. All submissions must preserve strict typing, zero `shell=True`, read-only evidence guarantees, and honest test evidence.

---

## Developer &amp; Maintainer

**Anand Binu Arjun**  
Creator &amp; Lead Developer — **ForensicNexus**  
*Cybersecurity | Digital Forensics | Secure Software Engineering*

<p>
  <a href="https://abarjun.online"><img src="https://img.shields.io/badge/Portfolio-abarjun.online-2563EB?style=flat-square&logo=googlechrome&logoColor=white" alt="Portfolio: abarjun.online" /></a>
  <a href="mailto:anandbinuarjun@zohomail.eu"><img src="https://img.shields.io/badge/Email-anandbinuarjun%40zohomail.eu-14B8A6?style=flat-square&logo=maildotru&logoColor=white" alt="Email Anand Binu Arjun" /></a>
  <a href="https://github.com/AnandBinuArjun"><img src="https://img.shields.io/badge/GitHub-AnandBinuArjun-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub: AnandBinuArjun" /></a>
  <a href="https://buymeacoffee.com/anandbinuarjun"><img src="https://img.shields.io/badge/Support-Buy%20Me%20a%20Coffee-FFDD00?style=flat-square&logo=buymeacoffee&logoColor=000000" alt="Support Anand Binu Arjun on Buy Me a Coffee" /></a>
</p>

See [AUTHORS.md](AUTHORS.md) and [CITATION.cff](CITATION.cff) for attribution and citation metadata.

---

## Licence

Original ForensicNexus source code is licensed under the **[Apache License 2.0](LICENSE)** (see [NOTICE](NOTICE)). Third-party runtime dependencies and isolated external forensic engine licences (including GPL/AGPL CLI isolation boundaries) are documented in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [docs/DEPENDENCY_LICENCE_MATRIX.md](docs/DEPENDENCY_LICENCE_MATRIX.md).

---

<div align="center">

**ForensicNexus**  
Acquire. Preserve. Analyse. Reconstruct. Prove.  
Created and maintained by **Anand Binu Arjun** &middot; [abarjun.online](https://abarjun.online)  
Licensed under Apache License 2.0 &middot; *Evidence Before Intelligence. Verification Before Conclusion.*

</div>
