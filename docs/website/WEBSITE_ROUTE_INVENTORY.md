# ForensicNexus Website — Route Inventory

**Total Static Routes (Post-Redesign Target):** 75+ static/SSG routes (`apps/website/`).

| Route Group | Routes | Source / Status |
| :--- | :--- | :--- |
| Core Product | `/`, `/features`, `/features/evidence-management`, `/features/investigation-intelligence`, `/features/reporting`, `/desktop`, `/enterprise`, `/screenshots`, `/system-requirements`, `/demo` (new) | Static SSG — White Editorial 2.0 |
| Download & Trust | `/download`, `/download/verify` (with local Web Crypto SHA-256 verifier), `/trust` (Trust Centre 2.0), `/security` | Backed by `releases-manifest.json` & `validation-snapshot.json` |
| Documentation & API | `/docs`, `/docs/[...slug]` (21 SSG guides), `/docs/api` (27 OpenAPI endpoints), `/learn`, `/help` | Backed by `lib/documentation/registry.ts` & `openapi-summary.json` |
| Community & Governance | `/contribute`, `/contribute/testing` (new), `/roadmap`, `/changelog` (new), `/about`, `/faq`, `/privacy`, `/license` | Static SSG — Apache-2.0 attribution |
| Research & Comparisons | `/case-studies`, `/knowledge-base`, `/compare`, `/compare/matrix`, `/compare/methodology`, `/compare/sources`, `/compare/open-source`, `/compare/commercial`, `/compare/tco`, `/compare/benchmarks`, `/compare/interop`, `/compare/[slug]` (12 SSG pages) | Backed by `content/comparisons/*.json` |
| Discovery & Machine-Readable | `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/llms.txt` | Generated at build time |
