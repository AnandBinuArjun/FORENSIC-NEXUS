# Changelog

All notable changes to ForensicNexus are documented in this file following Keep a Changelog conventions.

## [Unreleased] — 2026-12-11
### Added
- **NEXUS — Evidence Intelligence Studio Modular UI/UX Redesign (`apps/web`):**
  - Complete semantic design token system (`globals.css`, `Primitives.tsx`, `Icons.tsx`) supporting Carbon Dark (`#090B10` / `#76E6CF`), Platinum Light, and High-Contrast themes plus Comfortable/Compact density, with icon+text `<StatusBadge>` (never colour-only).
  - Global Application Shell (`AppShell.tsx`, `workspace-context.tsx`) with Next.js client navigation, breadcrumbs, active case selector, notification centre, live `/healthz` + `/readyz` probes, keyboard-navigable `Ctrl+K` Command Palette, and mobile navigation drawer (`360px`–`2560px`).
  - Editorial Command Centre (`/`), Specialist Forensic Studios & Live Method Validation Register (`/studios` backed by `GET /api/v1/methods`), and System Health & Security Posture (`/health` with explicit `LocalDevVault` vs WORM disclosure).
  - Modular 3-Panel Investigation Canvas (`/cases/[caseId]`): collapsible Tree/Trust Lens/Focus Mode, strict cross-case state reset, paginated read-only Hexadecimal & Safe-ASCII Explorer, connected cryptographic Custody Ledger with checkpoints & dual-owner hold/transfer workflows, Temporal Intelligence Explorer (Spine + Accessible Table + bookmarking), Findings & Independent Peer Review + Forensic Report Studio with all 5 real export formats (`JSON`, `Markdown`, `HTML`, `PDF`, `DOCX`), theme-aware NEXUS Entity Graph with Focus Mode and non-overlapping parallel edge labels, NEXUS Copilot with bounded artefact selection & redaction preview, and Case Admin (RBAC Memberships & Audit Trail).
- **Expanded Multi-Viewport UI QA &amp; 15 Genuine Screenshots:** Verified `0` horizontal overflow across 8 viewports (`360px`–`2560px`), mobile drawer, all routes/tabs, theme/density/palette/sign-out hygiene, and `0` uncaught JS exceptions (`scripts/documentation/verify_ui_zero_defects.py`, `scripts/documentation/capture_edge_cdp_screenshots.py`).

### Fixed
- **UI-03 (High):** Fixed studio category `<button className="card">` text contrast on `/studios` by explicitly inheriting `var(--text)` on `.card`.
- **UI-04 (Medium):** Fixed desktop visibility of `.mobile-menu-btn` caused by `.btn` specificity override.
- Caught and handled `subprocess.TimeoutExpired` in `services/worker/adapters/base.py:run_allowlisted_command()`.
- Fixed mobile `@media (max-width: 960px)` CSS cascade defect hiding the Command Centre behind `.sidebar` on narrow viewports.

## [v0.1.0-alpha] — 2026-12-10
### Added
- **Licensing & Alpha Release:** Approved and added root [Apache License 2.0](LICENSE) and [NOTICE](NOTICE); prepared `v0.1.0-alpha` release notes ([docs/RELEASE_NOTES_v0.1.0-alpha.md](docs/RELEASE_NOTES_v0.1.0-alpha.md)).
- **Phase 5 Hardening & Lab Validation:** Multi-page paginated PDF 1.4 & XML-escaped Unicode OOXML DOCX report exporters with Ed25519-signed export bindings (`tools/verify_report.py --document`), Windows extended-path SQLite URI fix in `browser_adapter.py`, and reproducible Windows endpoint lab investigation (`tools/run_lab_investigation_01.py`, `docs/case-studies/CASE_01_WINDOWS_ENDPOINT_LAB.md`).
- **Live CI Validation (`eaf87a8`):** All 5 CI jobs passing across PostgreSQL 16 `FORCE RLS` (10 adversarial checks), RustFS `1.0.7-glibc` S3 Object Lock (`403` deletion block), `--network=none --read-only` forensic sandbox (3x YARA & Sleuth Kit `fls`), Next.js 16.5.1 build, and MkDocs strict build.

## [0.0.1-dev] — 2026-12-09
### Added
- **Phase 0:** Gap inventory, ADRs, STRIDE threat model, dependency/licence matrix, milestone backlog, test traceability matrix, PostgreSQL migrations (`001`–`003`) with `FORCE ROW LEVEL SECURITY` and append-only triggers, typed OpenAPI 3.1 contract.
- **Phase 1:** Typed FastAPI control plane, OIDC JWT auth & RBAC with `404` non-member masking, `Idempotency-Key` enforcement, two-phase streaming ingest & local WORM (`0444`) vault, RFC 8785 JCS + SHA-256 + Ed25519 custody ledger & external checkpoints, offline manifest verifier (`tools/verify_manifest.py`), legal holds & dual-approval disposition, transactional outbox worker, Next.js UI, Docker Compose stack.
- **Phase 2–3:** Allowlisted adapters (`windows.evtx` XML/JSONL, `file.metadata` with safe ZIP traversal guard, `cloud.audit`, `network.pcap_email`, `malware.static`, plus external CLI wrappers in `Dockerfile.forensics`), strict UTC/original timeline normalisation, cited findings (`reviewer != author`), Ed25519-signed reports.
- **Phase 4–5:** Case-scoped entity graph with artefact provenance, local-first AI governance gateway (cloud egress block, cross-case block, prompt-injection scan, PII/secret redaction, abstention), imported mobile/OT normalisers, CycloneDX 1.5 SBOM (`tools/generate_sbom.py`), restore drill (`tools/restore_drill.py`), static readiness audit (`tools/verify_readiness.py`), CI/release workflows, and full documentation portal (`mkdocs.yml`, branding SVG, Mermaid diagrams, governance docs).

### Security
- Upgraded `next` to `16.5.1` resolving `CVE-2025-66478`, `postcss`, and `sharp` advisories (`npm audit`: 0 vulnerabilities).
