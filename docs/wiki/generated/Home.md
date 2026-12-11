![ForensicNexus — NEXUS Evidence Intelligence Studio](https://raw.githubusercontent.com/AnandBinuArjun/FORENSIC-NEXUS/main/docs/assets/branding/forensicnexus-banner.svg)

[![ForensicNexus CI](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/workflows/ci.yml/badge.svg)](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/workflows/ci.yml) [![Documentation QA](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/workflows/documentation.yml/badge.svg)](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/workflows/documentation.yml) [![Live Lab Validation](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/workflows/forensic-validation.yml/badge.svg)](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/workflows/forensic-validation.yml) ![Licence](https://img.shields.io/badge/Licence-Apache--2.0-0F766E?style=flat-square) ![Release](https://img.shields.io/badge/Release-v0.1.0--alpha-2563EB?style=flat-square)

Welcome to the official **ForensicNexus — NEXUS Evidence Intelligence Studio** knowledge base.

ForensicNexus is an open-source, evidence-first Digital Forensics and Incident Response (DFIR) platform engineered for cryptographic evidence preservation, reproducible isolated analysis, strict timestamp-preserving timelines, provenance-cited entity graphs, local-first AI governance, and offline-verifiable Ed25519-signed forensic reporting.

> **Project Maturity Notice (`v0.1.0-alpha` — Not Production-Ready):**  
> Reference commit `571742c` · Local backend suite: `56 passed, 2 skipped` · Live browser session-isolation regression: **PASSED (`8/8`)** · `npm audit`: **`0` vulnerabilities** · Verified screenshots: **`15`**.  
> External reference datasets (NIST CFReDS / Digital Corpora), Volatility 3 memory validation (`Case 03`), 100-scenario multi-model live Ollama evaluation, full Linux staging/DR drills, and independent human review (`G-11`) remain open. See [Project Maturity](Project-Maturity) and [Release Acceptance](Release-Acceptance).

## Application Showcase

![ForensicNexus Investigation Command Centre](https://raw.githubusercontent.com/AnandBinuArjun/FORENSIC-NEXUS/main/docs/assets/screenshots/02-dashboard.png)

*Investigation Command Centre — live OIDC session, operational KPIs, 7-stage DFIR lifecycle, and live forensic engine availability.*

![ForensicNexus Three-Panel Investigation Canvas](https://raw.githubusercontent.com/AnandBinuArjun/FORENSIC-NEXUS/main/docs/assets/screenshots/03-case-workspace.png)

*Three-Panel Investigation Canvas — Evidence Tree, Acquisition Wizard, Paginated Read-Only Hex Explorer, Evidence DNA, and Trust Lens.*

Explore all **15 genuine screenshots** in the [Application Showcase](Application-Showcase).

## Start Here (Role-Based Paths)

| Role | Recommended Path |
| :--- | :--- |
| **First-Time Users** | [Product Overview](Product-Overview) &rarr; [Quick Start](Quick-Start) &rarr; [First Investigation](First-Investigation) |
| **DFIR Investigators** | [Case Management](Case-Management) &rarr; [Evidence Vault](Evidence-Vault) &rarr; [Investigation Canvas](Investigation-Canvas) &rarr; [Report Studio](Report-Studio) |
| **Security Engineers** | [Security Architecture](Security-Architecture) &rarr; [Monitoring & Posture](Monitoring-and-Observability) &rarr; [AI Governance](AI-Governance) |
| **System Administrators** | [System Requirements](System-Requirements) &rarr; [Deployment Overview](Deployment-Overview) &rarr; [Backup & Disaster Recovery](Backup-and-Disaster-Recovery) |
| **Developers & Researchers** | [System Architecture](System-Architecture) &rarr; [API Reference](API-Reference) &rarr; [Developer Guide](Developer-Guide) &rarr; [Case Study Library](Case-Study-Index) |

## Evidence-First Investigation Lifecycle

```mermaid
flowchart LR
    A[Written Authority & Case] --> B[Streaming Acquisition]
    B --> C[SHA-256 Verification & WORM Lock]
    C --> D[Isolated --network=none Examination]
    D --> E[Artefacts, Timeline & Entity Graph]
    E --> F[Cited Finding & Independent Review]
    F --> G[Ed25519-Signed Report & Offline Verify]
```

See [System Architecture](System-Architecture) for the four-zone trust boundary diagram.

## Attribution

**ANAND BINU ARJUN (ABARJUN.ONLINE)** · [abarjun.online](https://abarjun.online) · [anandbinuarjun@zohomail.eu](mailto:anandbinuarjun@zohomail.eu) · Apache License 2.0
