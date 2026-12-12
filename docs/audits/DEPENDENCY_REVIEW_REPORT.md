# ForensicNexus — Dependency PR Review & GitHub Governance Report

**Audit Date:** 2026-12-12  
**Baseline Commit:** `675dd4a`  
**Open Pull Requests Reviewed:** 22 (fetched live via `gh pr list --state open --limit 30`)  
**Policy:** No PR is merged automatically. Every dependency update is classified by risk, compatibility, and `AGENTS.md` human-review gates.

---

## 1. Individual Review of All 22 Open Pull Requests

| PR | Branch / Target | Change Summary | Classification | Maintainer Action & Rationale |
| :--- | :--- | :--- | :--- | :--- |
| **#3** | `/apps/web` Dockerfile | `node:22-alpine` → `node:25-alpine` | `BREAKING_CHANGE` | **Do not merge.** Node 25 is a non-LTS odd release; stay on Node 22 LTS (or evaluate Node 24 LTS when aligned across CI and `apps/website`). |
| **#4** | `.github/workflows` | `actions/checkout` v4 → v7 | `READY_FOR_MAINTAINER_REVIEW` | Addresses GitHub Node 20 runner deprecation warnings. Verify pinned full 40-char commit SHA and re-run all workflows before merging. |
| **#5** | `.github/workflows` | `actions/attest-build-provenance` v2.4.0 → v4.2.2 | `BREAKING_CHANGE` | Major v2→v4 attestation action bump; verify compatibility with `gh attestation verify` and `desktop-release.yml` / `release.yml` before merging. |
| **#6** | `/services/api` Dockerfile | `python:3.12-slim-bookworm` → `3.13-slim-bookworm` | `BREAKING_CHANGE` | Minor Python runtime bump; must stay aligned with `services/worker`, CI Python 3.12, and PyInstaller desktop sidecar wheels. Hold until coordinated Python 3.13 migration. |
| **#7** | `.github/workflows` | `actions/setup-node` v4 → v7 | `READY_FOR_MAINTAINER_REVIEW` | Addresses Node 20 deprecation warnings. Verify pinned full commit SHA and lockfile caching on PR branch. |
| **#8** | `/services/worker` Dockerfile | `python:3.12-slim-bookworm` → `3.13-slim-bookworm` | `BREAKING_CHANGE` | Pair with #6 only during a coordinated Python 3.13 upgrade after verifying forensic adapter wheel compatibility. |
| **#9** | `.github/workflows` | `actions/setup-python` v5 → v7 | `READY_FOR_MAINTAINER_REVIEW` | Addresses Node 20 deprecation warnings. Verify pinned full commit SHA across all Python workflows. |
| **#11** | `/apps/web` | `typescript` 5.7.3 → 7.0.2 | `BREAKING_CHANGE` | Major compiler bump (TS 5 → TS 7). Do not merge blindly; requires full `tsc --noEmit`, Next.js 16.5.1 compatibility check, and Playwright E2E validation. |
| **#12** | `/services/api` | `cryptography` 50.0.2 → 51.0.1 | `SECURITY_PRIORITY` / `BREAKING_CHANGE` | **Mandatory Human Crypto Review (`AGENTS.md` §4).** Affects Ed25519 custody & report signing. Pair with #17 and run full `test_release_verification.py` & `verify_report.py` suites. |
| **#13** | `/services/api` | `pydantic-settings` 2.16.3 → 2.16.4 | `READY_FOR_MAINTAINER_REVIEW` | Patch release; low risk. Rebase and verify `pytest` + `pip-audit`. |
| **#14** | `/services/worker` | `sqlalchemy` 2.1.9 → 2.1.10 | `READY_FOR_MAINTAINER_REVIEW` | Patch release; pair with #19 and verify PostgreSQL 16 FORCE RLS CI job passes. |
| **#15** | `/services/api` | `fastapi` 0.165.0 → 0.165.2 | `READY_FOR_MAINTAINER_REVIEW` | Patch release; verify OpenAPI schema (`contracts/openapi.json`) parity and `validate_website_docs.py`. |
| **#16** | `/services/worker` | `pydantic-settings` 2.16.3 → 2.16.4 | `READY_FOR_MAINTAINER_REVIEW` | Patch release; pair with #13. |
| **#17** | `/services/worker` | `cryptography` 50.0.2 → 51.0.1 | `SECURITY_PRIORITY` / `BREAKING_CHANGE` | **Mandatory Human Crypto Review (`AGENTS.md` §4).** Pair with #12. |
| **#18** | `/apps/web` | `@types/node` 22.10.5 → 26.6.11 | `BREAKING_CHANGE` | Mismatches Node 22 LTS runtime. Keep `@types/node` aligned with the deployed Node LTS major version. |
| **#19** | `/services/api` | `sqlalchemy` 2.1.9 → 2.1.10 | `READY_FOR_MAINTAINER_REVIEW` | Patch release; pair with #14 and verify PostgreSQL 16 RLS tests. |
| **#20** | `/apps/web` | `react-dom` & `@types/react-dom` | `READY_FOR_MAINTAINER_REVIEW` | Pair with #21; verify `apps/web` build and 3-browser Playwright E2E. |
| **#21** | `/apps/web` | `react` & `@types/react` | `READY_FOR_MAINTAINER_REVIEW` | Pair with #20; verify `apps/web` build and 3-browser Playwright E2E. |
| **#22** | `/docs` | pip group (2 updates) | `READY_FOR_MAINTAINER_REVIEW` | Verify `mkdocs build --strict` in `documentation.yml` passes cleanly. |
| **#23** | `.github/workflows` | `aquasecurity/trivy-action` SHA update | `READY_FOR_MAINTAINER_REVIEW` | Verify upstream commit SHA `ed142fd0673e97e23eac54620cfb913e5ce36c25` and re-run `security.yml`. |
| **#24** | `/services/api` | `uvicorn` 0.54.0 → 0.56.0 | `READY_FOR_MAINTAINER_REVIEW` | Minor release; verify FastAPI startup, desktop loopback sidecar, and `pytest`. |
| **#25** | `copilot/fix-github-actions-job-failure` | Guard web image vulnerability remediation against regression | `REQUIRES_CHANGES` / `SUPERSEDED` | Opened 2026-12-11T18:55Z prior to subsequent `main` commits. Inspect diff against current `apps/web/Dockerfile` and close as superseded if redundant. |

### Summary Counts
- `READY_FOR_MAINTAINER_REVIEW`: **13** (#4, #7, #9, #13, #14, #15, #16, #19, #20, #21, #22, #23, #24)
- `SECURITY_PRIORITY` / `BREAKING_CHANGE`: **2** (#12, #17 — `cryptography` 50→51, requires human crypto review)
- `BREAKING_CHANGE` (hold / close): **6** (#3, #5, #6, #8, #11, #18)
- `REQUIRES_CHANGES` / `SUPERSEDED`: **1** (#25)

---

## 2. Recommended Solo-Maintainer GitHub Governance Plan (Maintainer Approval Required)

> Administrative GitHub settings are **NOT** modified automatically. Apply only after explicit maintainer review.

### A. Branch & Tag Protection Ruleset (`main` + `v*` release tags)
- **Target:** `main` branch (re-enable or replace the currently disabled `anand` ruleset)
- **Rules (Solo-Maintainer Safe):**
  - Block force pushes (`non_fast_forward`: blocked).
  - Block branch deletion (`deletion`: blocked).
  - Require linear history or PRs with **0 required external approvals** (so solo maintenance is never deadlocked), while enforcing **Required Status Checks** before merge:
    - `ForensicNexus CI`
    - `ForensicNexus Official Website CI (Build, Audit & Release Manifest)`
    - `Supply-Chain Security & SAST`
    - `Documentation QA & Portal Build`
  - **Release Tag Protection (`v*`):** Restrict tag creation/deletion/updates to repository maintainer only.

### B. Repository Metadata & Discoverability
- **Homepage URL:** `https://forensicnexus.abarjun.online`
- **Recommended Topics (15):**
  `digital-forensics`, `dfir`, `incident-response`, `cybersecurity`, `forensic-analysis`, `evidence-management`, `chain-of-custody`, `memory-forensics`, `open-source`, `tauri`, `fastapi`, `python`, `rust`, `nextjs`, `ai-security`

### C. Maintainer CLI Commands (Run Only When Approved)
```powershell
gh repo edit AnandBinuArjun/FORENSIC-NEXUS --homepage "https://forensicnexus.abarjun.online" --add-topic digital-forensics,dfir,incident-response,cybersecurity,forensic-analysis,evidence-management,chain-of-custody,memory-forensics,open-source,tauri,fastapi,python,rust,nextjs,ai-security
```
