# Final Release Engineering & Supply-Chain Security Report

**Date:** 2026-12-11  
**Source Commit:** `571742cfbb1d2df078c531ec27dd00cf689f5bd1`  
**Classification:** **`v0.1.0-alpha` — Not Production-Ready**

## 1. Initial Supply-Chain Audit Findings & Remediations

| ID | Finding | Remediation Implemented | Status |
| :--- | :--- | :--- | :--- |
| **SC-01** | `tools/generate_sbom.py` hardcoded version `"1.0.0"` and omitted source commit & lockfile SHA-256 digests. | Updated `tools/generate_sbom.py` to default to `0.1.0-alpha`, sort components deterministically, add `bom-ref`, record `source_commit` & lockfile SHA-256 digests; regenerated `docs/sbom.cdx.json`. | **PASSED** |
| **SC-02** | No `.github/dependabot.yml` for automated dependency security updates. | Added `.github/dependabot.yml` covering `pip` (`services/api`, `services/worker`), `npm` (`apps/web`), `docker`, and `github-actions`. | **PASSED** |
| **SC-03** | No dedicated SAST / dependency / secret / IaC scanning workflow. | Created `.github/workflows/security.yml` running Bandit, `pip-audit`, `npm audit`, Gitleaks, Trivy config scan, PR Dependency Review, and CodeQL (`python`, `javascript-typescript`). | **PASSED (CI execution on push)** |
| **SC-04** | `.github/workflows/ci.yml` lacked top-level `permissions: contents: read` and `concurrency`. | Added top-level `permissions: contents: read` and `concurrency` to `ci.yml`. | **PASSED** |
| **SC-05** | `apps/web/Dockerfile` ran `npm install` without `package-lock.json`; `api` and `web` Dockerfiles lacked `HEALTHCHECK`. | Updated `apps/web/Dockerfile` to copy `package-lock.json`, use `npm ci`, and added `HEALTHCHECK` to both `apps/web/Dockerfile` and `services/api/Dockerfile`. | **PASSED** |
| **SC-06** | `.github/workflows/release.yml` lacked keyless cryptographic signing, provenance metadata, and GHCR container staging. | Upgraded `release.yml` with `release-provenance.json`, keyless Sigstore Cosign (`cosign sign-blob` + `cosign verify-blob`), `actions/attest-build-provenance@v2`, `tools/verify_release.py`, and opt-in GHCR container builds (`publish_ghcr=false` default). | **PASSED (Live dispatch pending approval)** |
| **SC-07** | No offline release verification tool or negative tampering regression tests. | Created `tools/verify_release.py` and `tests/test_release_verification.py` (`6/6` tests passing). | **PASSED** |

## 2. Verified Local Test & Validation Results
- `python -m pytest -q`: **`62 passed, 2 skipped`** (`+6` new supply-chain & release verification tests; PostgreSQL RLS & MinIO Object Lock run in Linux CI).
- `python tools/generate_sbom.py --version 0.1.0-alpha`: Generated CycloneDX 1.5 SBOM with `22` pinned components, commit SHA, and 4 lockfile SHA-256 digests.
- `python tools/verify_readiness.py`: **PASSED** (`0 shell=True`, `0 dangerouslySetInnerHTML`, `0` secrets, valid SBOM, `FORCE RLS`).
- `python scripts/documentation/validate_assets.py`: **PASSED**.
- `python scripts/repository/validate_repo_health.py`: **PASSED**.
- **Blocked Locally (Executed in Linux CI / Maintainer Dispatch):** Live Docker image build, live Sigstore OIDC keyless signing, live CodeQL/Gitleaks/Trivy execution, and GHCR push require GitHub Actions Linux runners and maintainer `release-approval` environment sign-off.

## 3. Required GitHub Administrative Actions
1. Create the protected **`release-approval`** GitHub Actions environment under **Settings &rarr; Environments** with `@AnandBinuArjun` as required reviewer.
2. Enable **Dependabot alerts**, **Dependabot security updates**, and **Code scanning (CodeQL)** under **Settings &rarr; Code security**.
3. Apply the `main` branch ruleset in `docs/governance/GITHUB_BRANCH_PROTECTION.md`.
4. Do not set `publish_ghcr=true` or publish a GitHub Release until `release-approval` and required release gates are satisfied.
