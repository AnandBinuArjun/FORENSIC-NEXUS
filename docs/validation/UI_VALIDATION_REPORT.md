# NEXUS — Evidence Intelligence Studio UI/UX Validation Report

**Date:** 2026-12-11  
**Creator &amp; Lead Developer:** Anand Binu Arjun ([abarjun.online](https://abarjun.online))  
**Frontend Stack:** Next.js `16.5.1` (Turbopack), React `19.0.0`, TypeScript `5.7.3` (`0` npm audit vulnerabilities)

## 1. Automated Multi-Viewport, Functional &amp; Security QA (`scripts/documentation/verify_ui_zero_defects.py`)
Executed live against FastAPI + Next.js `16.5.1` production build via headless Microsoft Edge CDP (exit code `0`):

| Check | Scope / Viewports | Observed Result |
| :--- | :--- | :--- |
| **TypeScript Strict Check** | `cd apps/web; npm.cmd run typecheck` (`tsc --noEmit`) | **PASSED** (`0` errors) |
| **Production Build** | `cd apps/web; npm.cmd run build` (5 routes: `/`, `/studios`, `/health`, `/cases/[caseId]`, `/_not-found`) | **PASSED** (exit `0`) |
| **Responsive Overflow** | `360×800`, `390×844`, `768×1024`, `1024×768`, `1280×800`, `1440×900`, `1920×1080`, `2560×1440` | **PASSED** (`overflow: false` across all 8 viewports) |
| **Mobile Navigation Drawer** | `390×844` open/close mobile drawer (`role="dialog"`) | **PASSED** |
| **Forensic Studios Route** | `/studios` live Method Validation Register (`GET /api/v1/methods`) | **PASSED** |
| **System Health Route** | `/health` live `/healthz` + `/readyz` + `LocalDevVault` WORM disclosure | **PASSED** |
| **Theme Switching** | Carbon Dark &rarr; Platinum Light &rarr; High Contrast &rarr; Carbon Dark | **PASSED** (`["light", "high-contrast", "dark"]`) |
| **Workspace Density** | Comfortable &rarr; Compact | **PASSED** (`data-density="compact"`) |
| **NEXUS Command Palette** | Open, search/keyboard nav, &amp; dismiss (`Ctrl+K`) | **PASSED** |
| **Evidence DNA &amp; Trust Lens** | Deterministic SHA-256 visual bars + full 64-char hash + Copy SHA-256 | **PASSED** |
| **Paginated Hex Explorer** | Read-only byte window (`256B–2048B`), seek offset, Prev/Next | **PASSED** |
| **Connected Custody Ledger** | `CHAIN &amp; SIGNATURES VALID`, `prev_hash` &rarr; `event_hash`, Ed25519 sigs, checkpoints | **PASSED** |
| **Temporal Intelligence** | Original vs Normalised UTC toggle + Spine / Accessible Table view | **PASSED** |
| **Findings &amp; Report Studio** | Independent peer review + all 5 export buttons (`JSON`, `Markdown`, `HTML`, `PDF`, `DOCX`) | **PASSED** |
| **NEXUS Entity Graph** | Theme-aware SVG canvas + non-overlapping parallel edge labels + Focus Mode + table | **PASSED** |
| **NEXUS Copilot** | AI Amethyst boundary + `draft_unverified` governance banner + bounded artefact selector | **PASSED** |
| **Case Admin (RBAC &amp; Audit)** | Live `/memberships` + `/audit` trail | **PASSED** |
| **Session Sign-Out Hygiene** | `Sign Out` clears `window.sessionStorage.fn_bearer_token` | **PASSED** (`null`) |
| **Uncaught JS Exceptions** | All routes, tabs, themes, viewports &amp; Sign Out | **PASSED** (`0` uncaught errors) |

## 2. Defect Register (Found &amp; Remediated During Redesign QA)
| ID | Severity | Defect Observed | Root Cause | Resolution &amp; Verification |
| :--- | :--- | :--- | :--- | :--- |
| **UI-01** | Medium | TypeScript build error `TS2322` passing `selectedEvidence.sha256` to `EvidenceDNA` | Optional `sha256?: string \| null` vs `string \| null` | Coerced `selectedEvidence.sha256 ?? null`; `tsc --noEmit` passed with `0` errors |
| **UI-02** | High | Mobile `390×844` screenshot rendered full-screen `.sidebar` hiding Command Centre | `.sidebar { display: flex }` appeared after `@media (max-width: 960px)` in `globals.css` | Moved `@media (max-width: 960px)` to end of `globals.css`; verified `overflow=False` across `360px`–`2560px` |
| **UI-03** | High | Studio category `<button className="card">` headings on `/studios` rendered black text on dark `#11161E` surface | Browser default `button` `color: ButtonText` was not overridden on `.card` | Added `color: var(--text); font-family: inherit;` to `.card` in `globals.css`; verified visually in `14-forensic-studios.png` |
| **UI-04** | Medium | Mobile drawer trigger button remained visible on desktop command bar | `.btn { display: inline-flex }` appeared after `.mobile-menu-btn { display: none }` | Increased specificity to `.btn.mobile-menu-btn { display: none; }` on desktop and `inline-flex` under `@media (max-width: 960px)`; verified visually |

## 3. Honest Remaining UI/QA Limitations
- Cross-browser Firefox and WebKit Playwright execution remain pending a multi-browser CI/lab host (Chromium &amp; Microsoft Edge CDP verified on Windows).
- Volatility 3 Memory Forensics execution remains `unvalidated`/`blocked` pending external OS symbol tables and reference memory dumps, and is explicitly labelled as such in `/studios` and the Investigation Canvas.
- Automated `pytest` backend suite requires non-sandbox execution for asyncio/PostgreSQL/MinIO integration tests; backend routes were left untouched and exercised live end-to-end by `verify_ui_zero_defects.py` and `capture_edge_cdp_screenshots.py`.
