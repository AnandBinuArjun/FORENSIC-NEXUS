# Changelog

All notable changes to ForensicNexus are documented in this file following Keep a Changelog conventions.

## [Unreleased] — 2026-12-09
### Added
- **Phase 0:** Gap inventory, ADRs, STRIDE threat model, dependency/licence matrix, milestone backlog, test traceability matrix, PostgreSQL migrations (`001`–`003`) with `FORCE ROW LEVEL SECURITY` and append-only triggers, typed OpenAPI 3.1 contract.
- **Phase 1:** Typed FastAPI control plane, OIDC JWT auth & RBAC with `404` non-member masking, `Idempotency-Key` enforcement, two-phase streaming ingest & local WORM (`0444`) vault, RFC 8785 JCS + SHA-256 + Ed25519 custody ledger & external checkpoints, offline manifest verifier (`tools/verify_manifest.py`), legal holds & dual-approval disposition, transactional outbox worker, Next.js UI, Docker Compose stack.
- **Phase 2–3:** Allowlisted adapters (`windows.evtx` XML/JSONL, `file.metadata` with safe ZIP traversal guard, `cloud.audit`, `network.pcap_email`, `malware.static`, plus external CLI wrappers in `Dockerfile.forensics`), strict UTC/original timeline normalisation, cited findings (`reviewer != author`), Ed25519-signed reports.
- **Phase 4–5:** Case-scoped entity graph with artefact provenance, local-first AI governance gateway (cloud egress block, cross-case block, prompt-injection scan, PII/secret redaction, abstention), imported mobile/OT normalisers, CycloneDX 1.5 SBOM (`tools/generate_sbom.py`), restore drill (`tools/restore_drill.py`), static readiness audit (`tools/verify_readiness.py`), CI/release workflows, and full documentation portal (`mkdocs.yml`, branding SVG, Mermaid diagrams, governance docs).

### Security
- Upgraded `next` to `16.5.1` resolving `CVE-2025-66478`, `postcss`, and `sharp` advisories (`npm audit`: 0 vulnerabilities).
