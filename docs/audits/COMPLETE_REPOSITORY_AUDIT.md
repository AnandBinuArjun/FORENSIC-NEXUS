# ForensicNexus Complete Repository Audit & Sprint 1 Remediation Tracker

- **Baseline Commit:** `d3d4ac539cd758e5af054e71131d730700d80a54` (`main`)
- **Audit Date:** 2026-12-11
- **Baseline Automated Tests:** `85 passed, 2 skipped` (`pytest -q`); Desktop CI `48873620607` PASSED; Desktop Release `48880256599` PASSED; Main CI `48878100609` PASSED; Website CI `48878100479` PASSED.

---

## Prioritised Defect & Gap Register (P0–P3)

| ID | Severity | Component | File Path & Lines | Root Cause & Evidence | Remediation & Current Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **AUD-001** | **P0** | Website Release Trust | `scripts/website/sync_releases.py`, `validate_release_manifest.py` | Schema v1.0.0 checked URL allowlists and filename patterns without parsing/binding SHA-256 digests or separating Sigstore/provenance/OS code signing. | **FIXED (Sprint 1):** Upgraded to strict schema `2.0.0`, live `SHA256SUMS` parsing, atomic writes, optional live `cosign verify-blob`, and fail-closed validator + regression tests. |
| **AUD-002** | **P0** | Website Download & Verify | `apps/website/app/download/page.tsx`, `verify/page.tsx`, `SiteHeader.tsx` | Contradictory availability statements (`"Public installers await release approval"`) and hardcoded stale filenames (`ForensicNexus-Setup-x64.exe`, `v0.1.0-alpha.1`) remained after `v0.1.0-alpha` was published. | **FIXED (Sprint 1):** Driven dynamically from `releases-manifest.json` v2.0.0 with exact filenames, sizes, SHA-256 digests, signing identities, and honest Linux/macOS source-only posture. |
| **AUD-003** | **P0** | Live GitHub Release Notes | GitHub Release `v0.1.0-alpha` (ID `478872413`) | Remote release body contained raw Sigstore bundle JSON. | **FIXED (Sprint 1):** Replaced live GitHub Release description via `gh release edit` with clean `docs/releases/RELEASE_NOTES_v0.1.0-alpha_PUBLISHED.md`. |
| **AUD-004** | **P1** | Version Consistency | `version.json`, `apps/web`, `apps/desktop`, `CITATION.cff` | No single authoritative version manifest or CI test binding canonical `0.1.0-alpha` to WiX-compatible `0.1.0-1`. | **FIXED (Sprint 1):** Added `version.json` and `test_single_source_version_consistency_across_repo` in `tests/test_website_release_sync.py`. |
| **AUD-005** | **P1** | Technical SEO Sitemap | `apps/website/app/sitemap.ts` | Assigned `new Date()` (build timestamp) to every route's `lastModified`. | **FIXED (Sprint 1):** Replaced with explicit per-route `lastModified` dates. |
| **AUD-006** | **P1** | Native Desktop Workspace | `apps/desktop/src/`, `apps/desktop/src-tauri/src/` | Desktop frontend previously exposed only mode cards, diagnostics, and file hashing. | **IMPLEMENTED (Sprint 2):** Built 11-view NEXUS Desktop Workstation (Command Centre, Cases, Evidence DNA, Timeline, Findings, Custody, Reports, Studios, Copilot, Diagnostics, Ctrl+K Palette, High-Contrast toggle) backed by Rust-held `desktop_api_request` IPC proxy. Rust CI compile & clean Windows 11 UAT pending push. |
| **AUD-007** | **P1** | External Forensic Validation | `docs/case-studies/CASE_03_MEMORY_FORENSICS.md` | Volatility 3 memory forensics blocked pending authorised NIST CFReDS / Digital Corpora RAM dump and OS symbols. | **BLOCKED (Sprint 3):** Requires authorised external reference memory dataset. |
| **AUD-008** | **P1** | Staging, DR & AI Scale | `docs/validation/validation-register.json` (`G-10`, `G-15`, `G-16`) | Full Linux TLS/OIDC staging, full-platform DR, and 100-scenario live Ollama evaluation require dedicated Linux/GPU infrastructure. | **BLOCKED (Sprints 4–5):** Requires external Linux staging environment. |
| **AUD-009** | **P2** | Independent Human Review | `docs/audits/INDEPENDENT_REVIEW_PACK.md` (`G-11`, `G-14`) | Independent forensic, security, DPO, and manual WCAG 2.2 AA review pending. | **PENDING HUMAN REVIEW (Sprint 7):** Cannot be self-certified by automated CI. |
