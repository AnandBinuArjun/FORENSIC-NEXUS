# ForensicNexus — Remediation Baseline

**Date:** 2026-12-11  
**Baseline Commit SHA:** `c982a822f1d23a8f86defe7643f370294bfb1711`  
**Branch:** `main`  
**Creator & Lead Developer:** Anand Binu Arjun ([abarjun.online](https://abarjun.online))

## 1. Host & Runtime Environment
| Component | Observed Baseline |
| :--- | :--- |
| **Operating System** | Windows (PowerShell 5.1) |
| **Python Runtime** | `Python 3.12.10` |
| **Node.js Runtime** | `v26.13.0` |
| **Next.js / React / TS** | `next@16.5.1`, `react@19.0.0`, `typescript@5.7.3` |
| **Container Engine (`docker`)** | **NOT INSTALLED** on local Windows host (validated in GitHub Actions Linux CI) |
| **Local Ollama Daemon (`ollama`)** | **NOT INSTALLED** on local Windows host (validated in GitHub Actions `forensic-validation.yml`) |
| **External DFIR Binaries (`fls`, `vol`, `yara`, `tshark`, `zeek`)** | **NOT INSTALLED** on local Windows host (`fls` & `yara` validated in CI `--network=none` container; `vol` remains `BLOCKED`) |
| **Browser Automation** | Microsoft Edge headless CDP available locally; Playwright Chromium executed in GitHub Actions CI |

## 2. Baseline Test & Build Results (at `c982a822`)
| Verification Check | Command | Observed Result |
| :--- | :--- | :--- |
| **Backend Test Suite** | `python -m pytest -q` | `35 passed, 2 skipped` (`test_postgres_rls.py` skipped: no `POSTGRES_TEST_URL`; `test_minio_object_lock.py` skipped: no `MINIO_TEST_ENDPOINT`) |
| **Static Readiness Audit** | `python tools/verify_readiness.py` | **PASSED** (`0 shell=True`, `0 dangerouslySetInnerHTML`, `0` secrets, valid SBOM, `FORCE RLS` in migrations) |
| **Frontend TypeScript Check** | `cd apps/web; npm.cmd run typecheck` | **PASSED** (`0` errors) |
| **Frontend Production Build** | `cd apps/web; npm.cmd run build` | **PASSED** (5 routes built) |
| **Live UI QA Suite** | `python scripts/documentation/verify_ui_zero_defects.py` | **PASSED** (8 viewports, 0 uncaught JS errors) |
| **Docs & Asset Validation** | `python scripts/documentation/validate_assets.py` | **PASSED** (0 broken links/images, 15 screenshots verified) |

## 3. Baseline Findings Summary
1. **Session Isolation Race Condition (`DEF-01`, High):** `workspace-context.tsx` lacks `AbortController` cancellation, session generation counters, and automatic 401 session invalidation.
2. **Hardcoded Security Telemetry (`DEF-02`, High):** `AppShell.tsx` and `health/page.tsx` display hardcoded `PostgreSQL RLS: FORCED` and `Cloud AI Egress: DISABLED` badges even when running on SQLite or offline.
3. **Misleading AI Evaluation Metric (`DEF-03`, High):** `tools/eval_live_ollama.py` reports `citation_validity_rate: 1.0` when `total_claims == 0`, and lacks explicit failure gates for grounded/injection/redaction criteria.
4. **Unverified Accessibility Claim (`DEF-04`, Medium):** Command Palette labels High Contrast theme as `(WCAG AAA)` without formal AAA verification.
5. **Next.js Security Headers (`DEF-05`, Medium):** `apps/web/next.config.ts` does not emit `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, or CSP headers.
6. **Documentation & QA Naming Drift (`DEF-06`, Medium):** `README.md` and `docs/` contain inconsistent screenshot counts (`8` vs `11` vs `15`) and `verify_ui_zero_defects.py` implies an impossible zero-defect guarantee.
