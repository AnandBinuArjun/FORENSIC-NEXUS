# Release Security Validation Evidence

**Last Updated:** 2026-12-11  
**Baseline Commit:** `4da70152afb4b25d3d14226be51848e63d154c81` (with final hardening verified locally)  
**Classification:** **`v0.1.0-alpha` — Not Production-Ready**

## 1. Live Release Workflow Execution Log

| Run ID | Commit | Trigger Inputs | Observed Outcome | Diagnostic Findings & Action |
| :--- | :--- | :--- | :--- | :--- |
| `48846909607` | `4da7015` | `workflow_dispatch` | **FAILED** at Step 6 (`Validate strict SemVer & enforce canonical release acceptance gates`) | Fail-closed SemVer / release-classification gate blocked invalid or non-alpha tag before any build or signing. |
| `48847512021` | `4da7015` | `version_tag=v0.1.0-alpha`, `publish_ghcr=false` | **PARTIAL / BLOCKED BY TRIVY:**<br>- `validate-release-inputs`: **PASSED**<br>- `forensic-nexus-api` (build + Syft SBOM + Trivy): **PASSED**<br>- `forensic-nexus-worker` (build + Syft SBOM + Trivy): **PASSED**<br>- `forensic-nexus-forensics` (build + Syft SBOM + Trivy): **PASSED**<br>- `forensic-nexus-web`: **FAILED** at blocking Trivy `CRITICAL` scan | Blocking Trivy gate genuinely caught a fixable `CRITICAL` CVE in the `node:22-alpine` runtime image (`npm`/`apk` layer). Remediated in `apps/web/Dockerfile` by adding `apk upgrade --no-cache` and stripping unused global `npm`/`npx`/`yarn` from the standalone `runner` stage. Re-run pending maintainer push & dispatch. |

## 2. Hardening Verified Locally (Pre-Push)
- **Cryptographic Sigstore Fail-Closed Semantics (`tools/verify_release.py`):** `--require-signature` now invokes `cosign verify-blob` with exact `--certificate-identity` and `--certificate-oidc-issuer`; fake bundles, missing identities, and unavailable `cosign` all fail closed (`verified=False`).
- **Canonical Gate Enforcement (`tools/verify_release.py`):** Rejects duplicate gate IDs, missing canonical gates (`G-01`–`G-24`), invalid statuses, stale `validated_at` timestamps (`> 30` days), commit mismatches, and non-alpha releases while production gates remain open.
- **Container Archive SHA-256 Binding & Safe Staging Promotion (`.github/workflows/release.yml`):** Records `image-<name>.tar.sha256` at build time, binds archive hashes in `release-provenance.json`, verifies `sha256sum -c` prior to `docker load`, pushes first to `:staging-sha-<commit>`, signs & verifies immutable `@sha256:...` digest, and promotes to final `:<version_tag>` only after signature and provenance verification pass.
- **Blocking `CRITICAL,HIGH` Vulnerability Policy:** Upgraded blocking Trivy scan in `build-and-scan-containers` from `CRITICAL` to `CRITICAL,HIGH` (`ignore-unfixed: true`, `exit-code: "1"`).
- **Local Automated Suite:** `74 passed, 2 skipped` (`13/13` in `tests/test_release_verification.py`).
