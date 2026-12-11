# ForensicNexus GitHub Repository Audit

**Audit Date:** 2026-12-11  
**Baseline Commit:** `05b21ac28338b8669e20621f6c433f1a922fc11b`  
**Repository:** `https://github.com/AnandBinuArjun/FORENSIC-NEXUS` (Public · Apache-2.0)

## Severity-Ranked Findings

| ID | Severity | Area | Finding | Remediation Status |
| :--- | :--- | :--- | :--- | :--- |
| **GH-01** | **High** | `.github/ISSUE_TEMPLATE/config.yml` | Private security disclosure contact link pointed to the generic unrelated URL `https://github.com/security/advisories`. | **REMEDIATED** — Updated to repository-scoped `https://github.com/AnandBinuArjun/FORENSIC-NEXUS/security/advisories/new` + maintainer email. |
| **GH-02** | **High** | GitHub Settings (`main` branch) | Default branch `main` has no active branch protection ruleset. | **AWAITING MAINTAINER ACTION** — Actionable ruleset guide authored in `docs/governance/GITHUB_BRANCH_PROTECTION.md` with verified CI check names. |
| **GH-03** | **High** | `.github/workflows/release.yml` | Workflow was titled `Signed Release Gate` despite producing unsigned artefacts + SHA-256 checksums, and lacked explicit `permissions` and `timeout-minutes`. | **REMEDIATED** — Renamed honestly to `Release Artefact Preparation (Unsigned Draft)`, added `permissions: contents: read`, `timeout-minutes: 20`, `concurrency`, `verify_readiness.py`, `validate_assets.py`, and `validate_repo_health.py`. |
| **GH-04** | **Medium** | `MAINTAINERS.md` | Contained literal placeholder text (`update with repository owner handles and security contact email prior to public launch`). | **REMEDIATED** — Populated verified lead maintainer identity (`Anand Binu Arjun`, `@AnandBinuArjun`, `abarjun.online`, `anandbinuarjun@zohomail.eu`) and governance responsibilities. |
| **GH-05** | **Medium** | `ROADMAP.md` & `README.md` | `ROADMAP.md` (dated `2026-12-09`) and `README.md` metrics referenced outdated commit `0da47ce` (`15`/`42` tests) instead of `05b21ac` (`56 passed, 2 skipped`, CI `48836411759`, Live Lab `48836411911`). | **REMEDIATED** — Reconciled `ROADMAP.md`, `README.md`, and `docs/validation/validation-register.json` while preserving historical failed run `48831911928` separately. |
| **GH-06** | **Medium** | `SECURITY.md` | Referenced `"gated signed release workflow"` and a fixed `72 hours` SLA. | **REMEDIATED** — Clarified unsigned artefact prep workflow, best-effort disclosure response, supported versions table, and non-accreditation disclaimers. |
| **GH-07** | **Medium** | `.github/CODEOWNERS` & `.gitignore` | No `CODEOWNERS` file for security-sensitive paths; `.gitignore` lacked `.venv/`, `*.pem`, `*.key`, `*.dd`, `*.vmem`, `*.pcapng`, `*.aff4`, `*.evtx`, `site/`. | **REMEDIATED** — Added verified `.github/CODEOWNERS` (`@AnandBinuArjun`) and hardened `.gitignore`. |
| **GH-08** | **Low** | GitHub Metadata & Social Preview | Repository homepage, topics, social preview image, and GitHub Release entry for existing tag `v0.1.0-alpha` are not yet configured in GitHub Settings. | **PREPARED / AWAITING MAINTAINER ACTION** — Rendered `1280 × 640 px` `docs/assets/branding/forensicnexus-social-preview.png` and prepared exact GitHub Settings checklist. |
