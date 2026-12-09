# ForensicNexus Documentation Audit Report

**Audit Date:** 2026-12-09  
**Auditor:** Documentation Engineering & Architecture Review  
**Scope:** Complete repository audit prior to documentation restructuring and enhancement.

## 1. Existing Documentation Inventory

| Path | Category | Pre-Audit State | Assessment |
|---|---|---|---|
| `README.md` | Public Entry Point | 2-line scaffold stub ("No implemented forensic engine or validated results yet") | **Outdated / Discrepancy** — Phases 0–5 core API, worker, adapters, offline verifier, and Next.js 16.5.1 UI are now implemented and tested (`15 passed, 1 skipped`). |
| `PRD.md` | Product Spec | Concise 24-line draft table (`FN-01`–`FN-10`) | Needs executive summary, personas, non-functional requirements, prioritisation matrix, risks, and traceability links. |
| `AGENTS.md` | Engineering Rules | 3-paragraph summary | Needs structured sections (navigation, conventions, forensic integrity, testing obligations, prohibited behaviours, definition of done, escalation). |
| `ARCHITECTURE.md` | Architecture | 13-line prose summary | Missing C4 context, container/component diagrams, sequence diagrams, trust-boundary diagram, and clear implemented vs proposed distinction. |
| `DESIGN.md` | UI/UX Spec | 6-line summary | Missing design tokens, colour palette alignment, typography, component library, screen descriptions, and accessibility matrix. |
| `SECURITY.md` | Security Spec | 5-line summary | Needs full STRIDE summary, attack surface, OIDC/RBAC/RLS controls, key management, supply-chain security, and private vulnerability disclosure policy. |
| `FORENSIC_METHODOLOGY.md` | DFIR Methodology | 15-line summary | Needs structured procedures, timestamp normalisation rules, alternative explanations, standards alignment vs accreditation distinction. |
| `CHAIN_OF_CUSTODY.md` | Custody Protocol | 4-line summary | Needs lifecycle diagram, RFC 8785 JCS + Ed25519 signing specification, example JSON custody record, and offline verifier commands. |
| `EVIDENCE_SCHEMA.md` | Data Model | 5-line summary | Needs ER diagram, data dictionary, schema versioning, and example JSON payloads. |
| `AI_GOVERNANCE.md` | AI Policy | 4-line summary | Needs AI retrieval architecture diagram, policy gate workflow, redaction rules, prompt-injection defence, and prohibited actions. |
| `LAB_SETUP.md` | Authorised Lab | 3-line summary | Needs hardware/network topology, reference dataset provenance, lab exercises, and reset instructions. |
| `TESTING.md` | QA & Validation | 4-line summary | Needs test pyramid, actual executed commands/results, release gates, and explicit reporting of local PostgreSQL/Docker skips. |
| `DEPLOYMENT.md` | Operations | 4-line summary | Outdated final sentence ("specification scaffold, not deployable"). Needs Docker Compose, Kubernetes (proposed), air-gap, backup/DR, upgrade/rollback. |
| `API_CONTRACTS.md` | API Reference | 20-line draft | Needs versioning, RFC 9457 error catalogue, idempotency rules, complete endpoint inventory matching implemented routes, and curl examples. |
| `ROADMAP.md` | Roadmap | 8-line draft | Needs honest status of Phases 0–5, completed milestones, active blockers, and technical debt. |
| `docs/*.md` | Phase 0–5 Governance | `GAP_INVENTORY.md`, `ADRS.md`, `THREAT_MODEL.md`, `DEPENDENCY_LICENCE_MATRIX.md`, `MILESTONE_BACKLOG.md`, `TEST_TRACEABILITY.md`, `METHOD_REGISTER.md`, `RECOVERY_PROCEDURE.md`, `PRODUCTION_READINESS_CHECKLIST.md`, `SECURITY_REVIEW_PACK.md`, `DATA_PROTECTION_AND_RETENTION.md`, `INVESTIGATOR_UAT_PROTOCOL.md` | Solid foundational governance; needs cross-linking into unified docs portal and MkDocs navigation. |

## 2. Implementation-to-Documentation Discrepancies Identified
1. `README.md`, `apps/web/README.md`, `services/api/README.md`, `services/worker/README.md`, `infra/README.md`, and `tests/README.md` still claim "Reserved scaffold directory / no runtime functionality yet", whereas Phase 1–5 services, Next.js 16.5.1 UI, adapters, Dockerfiles, and 16 pytest tests are implemented.
2. `DEPLOYMENT.md` still states "This package is a specification scaffold", whereas `infra/docker-compose.yml`, `infra/scripts/run_live_verification.sh`, and Dockerfiles exist (though untested live on this Windows host due to absent Docker daemon).
3. `DESIGN.md` specifies dark graphite (`#0f1115`) + cyan (`#22d3ee`) which is implemented in `apps/web/src/app/globals.css`; branding banner and documentation should preserve this established palette alongside the forensic intelligence visual identity.

## 3. Missing Assets, Governance & Tooling
- **Branding:** Missing `docs/assets/branding/forensicnexus-banner.svg`.
- **Diagrams:** Zero Mermaid diagram source files under `docs/assets/diagrams/`.
- **Screenshots:** Zero captured screenshots under `docs/assets/screenshots/`. **Blocker:** `playwright` is not installed on this host, so genuine screenshots cannot be captured locally; a reusable Playwright harness (`scripts/documentation/capture_screenshots.py`) and `docs/SCREENSHOTS.md` catalogue will be created without fabricating images.
- **Open-Source Governance:** Missing `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `CHANGELOG.md`, `SUPPORT.md`, `GOVERNANCE.md`, `MAINTAINERS.md`, `AUTHORS.md`, `ACKNOWLEDGEMENTS.md`, `THIRD_PARTY_NOTICES.md`, `PRIVACY.md`, and `.github/ISSUE_TEMPLATE/*` + `PULL_REQUEST_TEMPLATE.md`. Also no root `LICENSE` file yet (Apache-2.0 recommended in `README.md`; maintainer approval required before applying).
- **Documentation Portal & QA:** Missing `mkdocs.yml`, `.github/workflows/documentation.yml`, and `scripts/documentation/validate_assets.py`. (`mkdocs` is not installed locally; YAML validity and internal link/asset checks will be verified via Python).

## 4. Prioritised Documentation Backlog
1. **P0:** Create branded SVG banner (`docs/assets/branding/forensicnexus-banner.svg`) and Mermaid diagrams (`docs/assets/diagrams/`).
2. **P0:** Redesign `README.md` with accurate badges, verified capability matrix, architecture/workflow diagrams, and reproducible Quick Start.
3. **P0:** Enhance all 14 root Markdown specifications to reflect actual implementation and British English standards.
4. **P1:** Build structured `docs/` guides, `SCREENSHOTS.md`, `FAQ.md`, `TROUBLESHOOTING.md`, `GLOSSARY.md`, and `docs/case-studies/` template + planned exercises.
5. **P1:** Add open-source governance files and GitHub issue/PR templates.
6. **P1:** Configure `mkdocs.yml`, `.github/workflows/documentation.yml`, and `scripts/documentation/` automation, then run local asset/link validation and write `docs/audits/DOCUMENTATION_IMPROVEMENT_REPORT.md`.
7. **P2 (External Host Required):** Run `scripts/documentation/capture_screenshots.py` on a Playwright-enabled host and `mkdocs build --strict` in CI.
