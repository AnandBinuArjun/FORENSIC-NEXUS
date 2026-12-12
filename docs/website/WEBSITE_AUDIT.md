# ForensicNexus Website — Pre-Implementation Audit (`NEXUS — Evidence Editorial 2.0`)

**Audit Date:** 2026-12-12  
**Baseline Commit:** `7a73b4f`  
**Website Directory:** `apps/website/`  
**Design Reference:** `https://www.chatwoot.com/` (layout rhythm, white editorial clarity, product-led storytelling — zero assets/copy/code copied)

---

## 1. Confirmed Defects & Design Gaps

| ID | Severity | Location | Confirmed Finding | Remediation |
| :--- | :--- | :--- | :--- | :--- |
| **WEB-01** | High | `apps/website/app/globals.css`, `components/SiteFooter.tsx`, `components/SiteHeader.tsx` | Announcement bar (`#14251f`), `.section-dark`, and `.site-footer` (`#090b10`) use dark/black backgrounds instead of the mandatory pure white/light theme. | Convert entire public website to **NEXUS — Evidence Editorial 2.0** (`#FFFFFF` / `#F8FAFC` / `#ECFDF5`, light neutral footer, zero dark sections). |
| **WEB-02** | Medium | `apps/website/app/page.tsx:117` | Hardcoded stale test count (`85+ Passing`) instead of current verified `108` pytest count. | Update credibility strip to accurate verified metrics (Apache-2.0, `v0.1.0-alpha`, 27 OpenAPI endpoints, 108 automated tests, Sigstore + SLSA verified). |
| **WEB-03** | Medium | `apps/website/components/SiteHeader.tsx` | Missing `Open Source` mega-menu and global `Ctrl+K` site-wide Search trigger in header. | Redesign sticky white `SiteHeader` with `Product`, `Solutions`, `Resources`, `Open Source`, `Compare` mega-menus + global `SearchDialog` (`Ctrl+K`). |
| **WEB-04** | Medium | `apps/website/app/demo/`, `app/changelog/`, `app/contribute/testing/` | Guided read-only Product Demo (`/demo`), Changelog (`/changelog`), and Alpha Tester Centre (`/contribute/testing`) routes are not yet implemented. | Implement all 3 routes with honest synthetic lab fixtures and zero backend mutation. |
| **WEB-05** | Medium | `apps/website/app/download/verify/page.tsx` | Missing optional in-browser local SHA-256 checksum verifier (zero network upload). | Add `ChecksumVerifier.tsx` using Web Crypto `crypto.subtle.digest` with 100 MiB memory guard and explicit publisher-identity disclaimer. |
| **WEB-06** | Medium | `apps/website/app/trust/page.tsx` | Trust Centre validation rows should be driven directly from canonical `validation-register.json` with category filters. | Generate `apps/website/content/validation-snapshot.json` and build interactive filterable Trust Centre 2.0. |
| **WEB-07** | Low | `apps/website/tests/website-e2e.mjs` | CI `48977924625` reported `total=1, critical=0` `axe-core` WCAG 2.2 AA violations on `/` and `/docs`. | Refine semantic landmarks, contrast tokens (`#101828` / `#475467` / `#087F65` on `#FFFFFF`), and log exact violation IDs in E2E. |
