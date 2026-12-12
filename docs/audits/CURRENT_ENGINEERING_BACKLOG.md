# ForensicNexus — Current Engineering Backlog

**Baseline Commit:** `57afef4fd1261f977cc73019deec5c2515786fc7`  
**Audit Date:** 2026-12-12  
**Release Classification:** `v0.1.0-alpha` (Pre-Release Alpha — Not Production-Ready)  
**Maintainer:** Anand Binu Arjun (`anandbinuarjun@zohomail.eu`)

> This backlog consolidates active engineering, validation, security, and governance findings verified directly against repository HEAD `57afef4`. Historical findings already remediated in prior sprints are excluded.

---

## Active Findings Register

### FND-CI-01 — Dynamic `playwright@latest` Installation in Website CI
- **Severity:** High (P1)
- **Affected Component:** Official Website CI (`apps/website`, `.github/workflows/website-ci.yml`)
- **File & Line:** `.github/workflows/website-ci.yml:68`, `apps/website/package.json`
- **Root Cause:** Playwright was installed dynamically at CI runtime via `npm install --no-save playwright@latest` rather than locked in `apps/website/package-lock.json`.
- **Reproduction:** Inspect `.github/workflows/website-ci.yml` step `Run Playwright browser E2E checks`.
- **Impact:** Non-reproducible browser E2E runs; upstream Playwright updates can break CI unexpectedly.
- **Proposed Remediation:** Pin exact `playwright` and `@axe-core/playwright` versions in `apps/website/package.json` and `apps/website/package-lock.json`, install via `npm ci`, and run `npx playwright install --with-deps chromium`.
- **Acceptance Criteria:** Zero dynamic `npm install` calls in `website-ci.yml`; `npm audit --audit-level=high` reports 0 vulnerabilities; Chromium E2E + axe-core WCAG 2.2 AA scan passes in CI.
- **Test Evidence:** Sprint 0 remediation (pending CI execution after commit).
- **External Prerequisites:** None.
- **Current Status:** `IN_PROGRESS` (Sprint 0)

---

### FND-REG-01 — Historical Commit Drift Across Validation Registers
- **Severity:** Medium (P2)
- **Affected Component:** Validation & Implementation Governance
- **File & Line:** `docs/validation/validation-register.json:6`, `docs/validation/implementation-register.json:4`, `docs/validation/documentation-coverage-register.json:3`
- **Root Cause:** Registers were updated across separate milestones (`2fca9bd`, `15dd0ae`, `32b60f2`) without an automated cross-register consistency auditor.
- **Reproduction:** Compare `reference_commit` / `baseline_commit` / `source_commit` across the three JSON registers.
- **Impact:** Reviewers cannot programmatically verify that register statuses, commit SHAs, and external prerequisites are internally consistent.
- **Proposed Remediation:** Implement `scripts/validation/audit_validation_registers.py` and `tests/test_validation_register_consistency.py` enforcing schema integrity, valid 40-char commit SHAs, allowed status enums, and fail-closed checks against contradictory `PASSED` claims on blocked gates; preserve historical commit evidence accurately.
- **Acceptance Criteria:** Automated auditor executes in `pytest` and passes with 0 inconsistencies.
- **Test Evidence:** `tests/test_validation_register_consistency.py` (Sprint 0).
- **External Prerequisites:** None.
- **Current Status:** `IN_PROGRESS` (Sprint 0)

---

### FND-DSK-01 — Native Desktop Clean-Machine Acceptance & Full UI Workflow (`REQ-DSK-01`)
- **Severity:** High (P0 for Beta)
- **Affected Component:** ForensicNexus Desktop (`apps/desktop/`, `services/desktop-runtime/`)
- **File & Line:** `apps/desktop/src/main.ts`, `apps/desktop/src-tauri/src/runtime.rs`, `docs/desktop/DESKTOP_VALIDATION_REPORT.md`
- **Root Cause:** Windows NSIS `.exe` and WiX `.msi` installers compile and verify in CI (`48901922439`), and Rust IPC routes are aligned with OpenAPI (`57afef4`), but full 27-step investigator acceptance on a clean Windows 11 x64 VM without developer tools has not been executed.
- **Reproduction:** Attempt clean-machine installation and end-to-end investigation on a stock Windows 11 x64 VM.
- **Impact:** `REQ-DSK-01` remains `IMPLEMENTED_UNVERIFIED`; cannot advance to Beta.
- **Proposed Remediation:** Complete end-to-end desktop workflow UI actions (evidence upload/finalize, run execution, findings approval, signed report download/verification) and execute the clean Windows 11 x64 VM test matrix.
- **Acceptance Criteria:** All 27 investigator workflow steps pass on a clean Windows 11 VM with recorded logs and screenshots in `docs/desktop/DESKTOP_VALIDATION_REPORT.md`.
- **Test Evidence:** Desktop CI `48901922439` (PASSED — compilation & unit tests only).
- **External Prerequisites:** Clean Windows 11 x64 virtual machine without Python/Node/Rust installed.
- **Current Status:** `IMPLEMENTED_UNVERIFIED` (Sprint 1)

---

### FND-SIGN-01 — Unsigned Windows Installers (No Authenticode EV Certificate)
- **Severity:** High (P1 for Beta / P0 for Stable)
- **Affected Component:** Release Distribution (`.github/workflows/desktop-release.yml`, `apps/website/content/releases-manifest.json`)
- **File & Line:** `apps/website/content/releases-manifest.json:29`
- **Root Cause:** No Windows Authenticode EV code-signing certificate or Azure Trusted Signing account is provisioned.
- **Reproduction:** Launch `ForensicNexus_0.1.0-1_x64-setup.exe` on Windows 11; Windows Defender SmartScreen displays an unknown publisher warning.
- **Impact:** Users must rely on SHA-256 + Sigstore Cosign + GitHub SLSA Provenance verification instead of OS-native publisher trust.
- **Proposed Remediation:** Provision legitimate Authenticode signing credentials (e.g., Azure Trusted Signing or HSM-backed EV cert) in protected GitHub release environment secrets and add RFC 3161 timestamping + `signtool verify`.
- **Acceptance Criteria:** `os_code_signed: true` verified via `signtool verify /pa /v`.
- **Test Evidence:** `apps/website/content/releases-manifest.json` accurately records `os_code_signed: false`.
- **External Prerequisites:** Paid Authenticode signing certificate or Azure Trusted Signing subscription owned by maintainer.
- **Current Status:** `BLOCKED` (External Credential Prerequisite)

---

### FND-FOR-01 — External Known-Answer Memory Validation (`REQ-ENT-03`, `G-09`)
- **Severity:** High (P0 for Beta)
- **Affected Component:** Forensic Worker & Memory Adapters (`services/worker/`)
- **File & Line:** `docs/validation/validation-register.json:68`, `docs/validation/implementation-register.json:38-51`
- **Root Cause:** Cases 01, 02, 04, and 05 are validated on synthetic laboratory fixtures; Case 03 (Volatility 3 memory forensics) requires `vol` binary, OS symbol tables, and an authorised known-answer memory dump (e.g. NIST CFReDS / Digital Corpora).
- **Reproduction:** Check `docs/validation/validation-register.json` gate `G-09`.
- **Impact:** `memory.volatility3` remains fail-closed (`403`) in production mode; `G-09` remains `PARTIAL`.
- **Proposed Remediation:** Execute Case 03 in an authorised Linux forensic lab against a licensed known-answer memory image and record precision/recall/ground-truth observations.
- **Acceptance Criteria:** Reproducible Case 03 validation report with dataset SHA-256, Volatility 3 version, and verified artefact comparison.
- **Test Evidence:** Cases 01, 02, 04, 05 synthetic tests passing; Case 03 `BLOCKED`.
- **External Prerequisites:** Authorised Linux forensic lab host + licensed external known-answer memory image + Volatility 3 symbol packs.
- **Current Status:** `BLOCKED` (Sprint 2 — External Dataset & Host)

---

### FND-AI-01 — Full 100-Scenario Local Ollama Evaluation (`G-10`)
- **Severity:** Medium (P1 for Beta)
- **Affected Component:** Local AI Evaluation (`datasets/ai_eval/v1.0.0/scenarios.json`)
- **File & Line:** `docs/validation/validation-register.json:47-54,69`
- **Root Cause:** Only the 4-scenario live Ollama smoke test (`qwen2.5:3b`) has run in CI; the full 100-scenario dataset (60 dev / 40 held-out) including prompt-injection resistance requires dedicated local Ollama compute.
- **Reproduction:** Check `docs/validation/validation-register.json` gate `G-10`.
- **Impact:** `G-10` remains `PARTIAL`; `AI_ENABLED_IN_PRODUCTION` remains `false` fail-closed.
- **Proposed Remediation:** Execute all 100 scenarios against pinned local Ollama models in an isolated GPU/CPU lab and publish measured citation, abstention, and injection-resistance rates.
- **Acceptance Criteria:** Full 100-scenario evaluation report recorded in `docs/validation/AI_EVALUATION_RESULTS.md`.
- **Test Evidence:** 4-scenario CI smoke test passing (`48861702755`).
- **External Prerequisites:** Isolated Linux/GPU host with Ollama installed.
- **Current Status:** `PARTIAL` (Sprint 3 — External Compute)

---

### FND-OPS-01 — Linux Production Staging, Full DR & Upgrade/Rollback Drills (`G-15`, `G-16`, `G-23`)
- **Severity:** High (P0 for Stable)
- **Affected Component:** Enterprise Deployment (`infra/`, `database/migrations/`)
- **File & Line:** `docs/validation/validation-register.json:74-75,82`
- **Root Cause:** PostgreSQL RLS and RustFS Object Lock pass in ephemeral CI containers, and `pg_dump`/`psql` DB DR passes in CI, but full-stack Linux staging (OIDC IdP + TLS proxy + S3 Object Lock + KMS + worker isolation + full platform DR + live upgrade/rollback) requires an authorised Linux staging host.
- **Reproduction:** Check `docs/validation/validation-register.json` gates `G-15`, `G-16`, `G-23`.
- **Impact:** Enterprise production staging (`G-15`) remains `BLOCKED`; `G-16` and `G-23` remain `PARTIAL`.
- **Proposed Remediation:** Provision authorised Linux staging infrastructure and execute full end-to-end investigation, full-platform DR (measuring RPO/RTO), and upgrade/rollback drills.
- **Acceptance Criteria:** Recorded staging, DR, and rollback evidence with actual RPO/RTO measurements.
- **Test Evidence:** CI container tests (`48901922531`) PASSED; staging host `BLOCKED`.
- **External Prerequisites:** Authorised Linux staging VM/cluster with Docker, TLS domain, and OIDC IdP.
- **Current Status:** `BLOCKED` (Sprints 4–5)

---

### FND-A11Y-01 — Automated axe-core & Manual WCAG 2.2 AA Validation (`G-14`)
- **Severity:** Medium (P1 for Beta)
- **Affected Component:** Website (`apps/website`), Web Studio (`apps/web`), Desktop (`apps/desktop`)
- **File & Line:** `docs/validation/validation-register.json:73`, `apps/website/tests/website-e2e.mjs`
- **Root Cause:** Keyboard nav and non-colour-only status badges are implemented, but automated `axe-core` regression checks and manual NVDA/VoiceOver screen-reader testing were not yet integrated.
- **Reproduction:** Inspect `apps/website/tests/website-e2e.mjs`.
- **Impact:** `G-14` remains `PARTIAL`.
- **Proposed Remediation:** Integrate `@axe-core/playwright` in `website-e2e.mjs` (Sprint 0) and execute manual NVDA screen-reader testing across Web Studio and Desktop (Sprint 6).
- **Acceptance Criteria:** Zero critical/serious automated `axe-core` violations + recorded manual screen-reader audit.
- **Test Evidence:** Automated axe-core integration added in Sprint 0; manual screen-reader audit pending.
- **External Prerequisites:** Human accessibility tester with NVDA / VoiceOver.
- **Current Status:** `PARTIAL` (Sprint 0 automated / Sprint 6 manual)

---

### FND-GOV-01 — Open Dependency PRs (22), Disabled Ruleset, Empty Topics & Independent Review (`G-11`, `G-24`)
- **Severity:** Medium (P2)
- **Affected Component:** GitHub Repository Governance & External Reviews
- **File & Line:** GitHub repository settings (`anand` ruleset, topics, 22 open Dependabot PRs), `docs/validation/validation-register.json:70,83`
- **Root Cause:** Solo maintainer repository settings require explicit maintainer administrative approval; independent AppSec, DFIR, and DPO reviewers have not yet executed external reviews.
- **Reproduction:** Run `gh pr list --state open` (returns 22 open PRs).
- **Impact:** `G-11` (`PENDING INDEPENDENT REVIEW`) and `G-24` (`PARTIAL`) remain open; repository discoverability and branch protection are not enforced on GitHub.
- **Proposed Remediation:** Produce individual dependency PR review classification (`DEPENDENCY_REVIEW_REPORT.md`), prepare solo-maintainer-safe branch/tag ruleset recommendations, and maintain `docs/audits/INDEPENDENT_REVIEW_PACK.md` for external reviewers.
- **Acceptance Criteria:** Maintainer reviews/applies approved GitHub settings; qualified external reviewers supply independent sign-offs.
- **Test Evidence:** Verified `22` open PRs via `gh pr list` on 2026-12-12.
- **External Prerequisites:** Maintainer GitHub admin approval + independent external AppSec/DFIR/DPO reviewers.
- **Current Status:** `PENDING_INDEPENDENT_REVIEW` / `OPEN` (Sprint 7)
