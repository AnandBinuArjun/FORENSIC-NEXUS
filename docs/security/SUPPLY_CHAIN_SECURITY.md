# Software Supply-Chain Security & Release Architecture

**Status:** Controls Implemented in CI/CD & Offline Verifier (`v0.1.0-alpha` — Live Sigstore & GHCR Dispatch Pending Maintainer Approval)  
**Scope:** Source integrity, dependency scanning, SAST, GitHub Actions hardening, CycloneDX 1.5 SBOM, keyless Sigstore signing, GitHub Build Provenance attestations, and independent offline verification.

## 1. Secure Release Lifecycle & Trust Boundaries

```mermaid
flowchart LR
    A["Source Commit (main)"] --> B["Pull Request & CODEOWNERS"]
    B --> C["Security Scanning (CodeQL, Bandit, Gitleaks, pip-audit, npm audit, Trivy)"]
    C --> D["Automated CI (RLS, Object Lock, Sandbox, 3-Browser Playwright)"]
    D --> E["Reviewed Merge to main"]
    E --> F["Staged Release Workflow (release-approval Environment)"]
    F --> G["CycloneDX 1.5 SBOM + Provenance JSON + SHA256SUMS.txt"]
    G --> H["Keyless Sigstore Cosign Sign + GitHub Attestation"]
    H --> I["Offline Verification (tools/verify_release.py)"]
    I --> J["Maintainer Approval & Distribution"]
```

## 2. Strict Separation of Signing Credentials
- **Software Distribution Signing:** Uses short-lived OIDC identity-based **Sigstore Cosign** (`cosign sign-blob`) and **GitHub Build Provenance Attestations** (`actions/attest-build-provenance@v2`) inside the protected `release-approval` environment. No long-lived private release keys are stored in the repository.
- **Forensic Custody & Report Signing:** Uses dedicated Ed25519 / KMS keys (`KMS_KEY_ID` / `CUSTODY_SIGNING_PRIVATE_KEY_B64`) managed exclusively by the deploying organisation's secret manager. Software release signing credentials and forensic custody keys are **never** shared or reused.

## 3. Dependency, SAST & Secret Security Controls
- **Automated Updates:** `.github/dependabot.yml` proposes weekly updates across `pip` (`services/api`, `services/worker`), `npm` (`apps/web`), `docker`, and `github-actions`.
- **Automated Scanning (`.github/workflows/security.yml`):**
  - **Python SAST & CVEs:** `bandit` (high-severity fail gate) + `pip-audit --strict` on pinned requirements.
  - **Node.js CVEs:** `npm audit --audit-level=high` on `apps/web`.
  - **Secret Scanning:** `gitleaks/gitleaks-action@v2` over full history.
  - **Container & IaC Config:** `aquasecurity/trivy-action` (`scan-type: config`) on Dockerfiles and `infra/`.
  - **Static Analysis:** GitHub CodeQL (`python`, `javascript-typescript`).
  - **PR Gate:** `actions/dependency-review-action@v4` on pull requests (`fail-on-severity: high`).
- **Vulnerability Exception Policy:** No vulnerability may be suppressed without a documented justification, compensating control, and explicit expiry date reviewed by `@AnandBinuArjun`.

## 4. Independent Offline Release Verification
Operators verify downloaded release artefacts before deployment:

```bash
# 1. Verify Sigstore Cosign keyless signature over SHA256SUMS.txt
cosign verify-blob \
  --bundle SHA256SUMS.txt.sigstore.json \
  --certificate-identity-regexp "^https://github.com/AnandBinuArjun/FORENSIC-NEXUS/.github/workflows/release.yml@" \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
  SHA256SUMS.txt

# 2. Verify checksums, SBOM integrity, provenance commit & version offline
python tools/verify_release.py \
  --dir ./release_bundle \
  --expected-version v0.1.0-alpha \
  --expected-commit <40-char-commit-sha> \
  --require-signature
```

## 5. Emergency Security Patch Workflow
1. Receive private report per `SECURITY.md` and triage severity.
2. Develop and test the fix on a private branch/fork with regression tests; never weaken `FORCE RLS`, `shell=False`, or fail-closed production defaults.
3. Run full CI (`ci.yml`), SAST (`security.yml`), and Documentation QA (`documentation.yml`).
4. Trigger `release.yml` (`release-approval` environment) for a patch version tag, verify Sigstore signature and `tools/verify_release.py`, publish advisory and release notes, and record the incident in `CHANGELOG.md`.

> **Non-Certification Notice:** ForensicNexus does not claim a specific SLSA certification level or OpenSSF Scorecard certification. Reproducibility of container builds depends on upstream base-image digests and OS package timestamps; bit-for-bit container reproducibility is not claimed without matching image digests.
