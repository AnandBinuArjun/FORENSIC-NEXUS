# ForensicNexus Website — Redesign Plan (`NEXUS — Evidence Editorial 2.0`)

**Design System:** Pure white/light theme (`#FFFFFF`, `#F8FAFC`, `#F9FAFB`, `#ECFDF5`), brand emerald (`#087F65` / `#065F46`), slate typography (`#101828` / `#475467` / `#667085`), borders (`#E4E7EC` / `#D0D5DD`), `Manrope` + `Geist Sans` + `Geist Mono`, 1280px max width.

## Execution Phases
1. **Phase 1 — White Editorial 2.0 Foundation:** Refactor `globals.css` (eliminate all dark sections & black footer), redesign `SiteHeader.tsx` (white sticky bar + 5 mega-menus + `Ctrl+K` `GlobalSearchDialog`), redesign `SiteFooter.tsx` (light neutral footer), and restrain `AnnouncementBar` to pale emerald/white reading directly from `releases-manifest.json`.
2. **Phase 2 — Product-Led Homepage (`app/page.tsx`):** White hero, 8-tab interactive `ProductShowcase` with lightbox, verified credibility strip, 7-stage forensic lifecycle workflow, numbered Evidence Management (`01–04`), Investigation Intelligence, white+emerald AI-Assisted Investigation, 12-discipline Forensic Capabilities overview, Signed Reporting, interactive `UseCaseTabs`, Open Source & Trust, and pale-emerald Community CTA.
3. **Phase 3 — Download, Trust 2.0 & Verification:** Add browser-local `ChecksumVerifier.tsx` on `/download/verify` and data-driven filterable Trust Centre 2.0 on `/trust` powered by `validation-register.json`.
4. **Phase 4 — Guided Demo, Changelog & Alpha Tester Centre:** Implement `/demo` (8-step read-only walkthrough), `/changelog`, and `/contribute/testing`.
5. **Phase 5 — Verification:** Update `sitemap.ts`, `llms.txt`, `validate_website_docs.py`, and `website-e2e.mjs`; run `tsc --noEmit`, `next build`, `npm audit --audit-level=high`, and full `pytest -q`.
