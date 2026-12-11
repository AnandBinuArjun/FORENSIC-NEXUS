# Release Pipeline Security Remediation & Review

**Review Date:** 2026-12-11  
**Baseline Commit:** `3d7220a732ee36c9079413f1b0a619ccfd953fcf`  
**Classification:** **`v0.1.0-alpha` — Not Production-Ready**

## 1. Remediated Release Pipeline Security Findings

| ID | Severity | Finding | Remediation Implemented | Verification |
| :--- | :--- | :--- | :--- | :--- |
| **RP-01** | **Critical** | Previous `release.yml` built and pushed GHCR images directly when `publish_ghcr=true`, skipping Trivy image scanning in publish mode. | Split into strict staged jobs: `build-and-scan-containers` builds locally to an exact OCI tarball (`image-<name>.tar`), generates a full Syft CycloneDX SBOM (OS + transitive deps), and runs a **blocking Trivy scan (`exit-code: "1"`, `CRITICAL`, `ignore-unfixed: true`)** before approval. `publish-and-sign-containers` loads the **exact previously scanned tarball** (`docker load`, zero rebuild), pushes to GHCR, signs by immutable digest with Cosign, and verifies the signature. | Static YAML & workflow review; live dispatch with `publish_ghcr=false` pending maintainer trigger |
| **RP-02** | **High** | Untrusted `inputs.version_tag` was interpolated directly into workflow shell scripts (`${{ inputs.version_tag }}`). | Removed all direct `${{ inputs.version_tag }}` shell interpolations; passed exclusively via `env: RELEASE_VERSION` and validated via strict SemVer regex in `tools/verify_release.py --validate-version-only`. | `tests/test_release_verification.py::test_version_validator_rejects_workflow_injection_and_malformed_tags` (**PASSED**) |
| **RP-03** | **High** | GitHub Actions in `release.yml`, `security.yml`, and `documentation.yml` used mutable major tags (`@v4`, `@v3`). | Pinned all Actions in `release.yml`, `security.yml`, and `documentation.yml` to verified 40-character upstream commit SHAs with version comments. | Verified against live GitHub API tag refs |
| **RP-04** | **High** | Sigstore verification used a broad `--certificate-identity-regexp` pattern and did not sign published container images by digest. | Tightened to exact `--certificate-identity "https://github.com/${REPO_NAME}/.github/workflows/release.yml@${SOURCE_REF}"` and added `cosign sign` + `cosign verify` by immutable `@sha256:...` digest on GHCR images. | Workflow review; live Sigstore OIDC dispatch pending maintainer trigger |
| **RP-05** | **Medium** | `tools/verify_release.py` did not reject duplicate `SHA256SUMS.txt` entries, path traversal/symlinks, container digest substitution, or enforce release classification gates. | Added duplicate/traversal/absolute-path/symlink rejection, container digest verification, explicit checksum-vs-signature separation, and canonical `validation-register.json` gate enforcement (alpha allowed on core gates; beta/rc/production fail closed). | `tests/test_release_verification.py` (`10/10` **PASSED**) |
| **RP-06** | **Medium** | Application SBOM covered only 22 direct pinned dependencies (`tools/generate_sbom.py`), omitting OS packages and transitive container deps. | Integrated `anchore/sbom-action` (Syft) in `build-and-scan-containers` to generate per-image CycloneDX SBOMs covering OS packages and transitive dependencies alongside the source-manifest SBOM. | Workflow configured; live Syft output captured on dispatch |

## 2. Live Validation Status
- **Local Verification:** `71 passed, 2 skipped` (`pytest`), `verify_readiness.py` **PASSED**, `validate_repo_health.py` **PASSED**, `validate_assets.py` **PASSED**, `pip-audit --strict` **0 CVEs** across API, Worker, and Docs requirements.
- **GitHub Actions (Live on `3d7220a`):** `Supply-Chain Security & SAST` Run `48845569872` **PASSED** (Bandit, `pip-audit`, `npm audit`, Gitleaks, Trivy config, CodeQL Python + JS/TS).
- **Pending Live Maintainer Dispatch:** Live execution of `.github/workflows/release.yml` (`publish_ghcr=false` first, then optional `publish_ghcr=true` only after `release-approval` environment confirmation) has **not** yet been triggered and remains `PENDING MAINTAINER DISPATCH`.
