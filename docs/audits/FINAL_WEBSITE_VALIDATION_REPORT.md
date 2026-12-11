# ForensicNexus Official Website & Windows CI Remediation — Final Validation Report

- **Verified CI Commit:** `cddc6822139e96b8912fb4f1923d8d3e6bf0f709` (`main`)
- **Website CI Commit:** `344de77` (`main`)
- **Proposed Production URL:** `https://forensicnexus.abarjun.online`
- **Maintainer:** Anand Binu Arjun (`anandbinuarjun@zohomail.eu`, `https://abarjun.online`)
- **Licence:** Apache-2.0
- **Current Release Classification:** `v0.1.0-alpha` (Pre-Release Alpha — Not Production-Ready)

---

## 1. Windows Desktop CI Build Failure Remediation (`48863742114` & `48864758044`)

| Item | Result |
| :--- | :--- |
| **Root Cause** | `.github/workflows/desktop-ci.yml` ran `Stage & verify every backend resource SHA-256, platform & commit via stage_backend.py` on `windows-latest` without an explicit shell, causing PowerShell (`pwsh`) to interpret bash `\` line continuations and `"$SOURCE_COMMIT"` literally. |
| **Remediation** | Switched the step to explicit `shell: pwsh` with `$env:SOURCE_COMMIT`, deterministic fallback discovery under `resources_raw`, and strict backslash rejection in `scripts/desktop/stage_backend.py`. |
| **Regression Test** | Added `test_desktop_ci_windows_staging_uses_valid_pwsh_syntax_and_rejects_backslashes` in `tests/desktop/test_desktop_security.py` (**9/9 passed** locally). |
| **Live CI Re-Verification** | **PASSED** — Desktop CI Run `48873620607` (5/5 jobs passed on `cddc682`, including Windows WiX `.msi` + NSIS `.exe` version fix `0.1.0-1` and `verify_installer.py`; 55,860,040-byte unsigned alpha artefact `forensicnexus-desktop-windows-x64-unsigned-alpha` uploaded). Main CI `48873620954` (7/7), Supply-Chain Security `48873620713`, Documentation QA `48873620598`, and Website CI `48866665615` all **PASSED**. |

---

## 2. Official Public Website (`apps/website/`) Verification

| Check | Outcome | Evidence |
| :--- | :--- | :--- |
| **Locked Dependencies & Security Audit** | **PASSED** | `npm install --no-fund` + `npm audit --audit-level=high`: 29 packages installed, **0 vulnerabilities**, committed `apps/website/package-lock.json`. |
| **TypeScript Strict Check** | **PASSED** | `npm run typecheck` (`tsc --noEmit`): 0 errors. |
| **Next.js Production Build** | **PASSED** | `npm run build` (Next.js 16.5.1 Turbopack): **21/21 static routes prerendered** in 692 ms. |
| **Release Manifest Synchronisation** | **PASSED** | `scripts/website/sync_releases.py` & `scripts/website/validate_release_manifest.py` confirmed `published_release_count: 0`, `distribution_status: NO_PUBLISHED_RELEASES`. Temporary CI artefacts excluded. |
| **Technical SEO, GEO & AEO** | **PASSED** | Unique metadata/canonicals across all pages, `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, `/llms.txt`, and JSON-LD (`WebSite`, `SoftwareApplication`, `SoftwareSourceCode`, `Person`, `BreadcrumbList`, `FAQPage`). No fictitious `Organization` or ratings. |
| **HTTP Security Headers** | **CONFIGURED** | Strict CSP (`default-src 'self'`), HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `poweredByHeader: false` in `apps/website/next.config.ts`. |
| **Repository & Docs Validators** | **PASSED** | `tools/verify_readiness.py`, `scripts/repository/validate_repo_health.py`, and `scripts/documentation/validate_assets.py` all passed with 0 errors. |

---

## 3. Remaining External / Maintainer Actions (Not Executed Automatically)

1. **Commit & Push:** Requires explicit maintainer approval to commit and push these changes to `origin/main` (which will trigger `Desktop CI` and `Website CI`).
2. **Domain & Hosting Deployment:** DNS configuration for `https://forensicnexus.abarjun.online` and external hosting deployment require maintainer action (`docs/website/WEBSITE_DEPLOYMENT.md`).
3. **GitHub Administrative Settings:** Repository homepage (`https://forensicnexus.abarjun.online`), topics, branch protection rulesets, and GitHub Discussions require maintainer configuration in GitHub Settings.
4. **Public Desktop Releases:** Downloads on `/download` remain intentionally unavailable until an approved GitHub Release is published and clean-machine Windows installation + Authenticode signing are completed.
