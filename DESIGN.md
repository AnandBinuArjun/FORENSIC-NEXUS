# Investigator UX & Design System

**Status:** Implemented in [`apps/web`](apps/web) (`Next.js 16.5.1`, strict TypeScript)

## 1. Design Philosophy
ForensicNexus prioritises **clarity, provenance visibility, and cognitive calm** during high-stakes investigations. Every metric, badge, table row, and preview is populated strictly from live API responses—never hardcoded or synthetic placeholders.

## 2. Established Colour Palette & Design Tokens
Preserved from `apps/web/src/app/globals.css`:

| Token | Hex | Usage |
|---|---|---|
| `--bg` | `#0F1115` | Primary dark graphite workspace background |
| `--surface` | `#161A20` | Card and panel surfaces |
| `--surface-alt` | `#1D222A` | Secondary interactive surfaces / buttons |
| `--border` | `#2A313D` | Structural borders and table dividers |
| `--text` | `#E6EDF3` | Primary high-contrast foreground text |
| `--text-muted` | `#9AA5B4` | Labels, metadata, and secondary hints |
| `--accent` | `#22D3EE` | Primary cyan interactive focus and actions |
| `--green` | `#10B981` | Verified integrity / valid chain status (paired with text) |
| `--amber` | `#F59E0B` | Warnings, legal holds, missing timezone, unverified AI drafts |
| `--red` | `#EF4444` | Integrity failures, quarantined evidence, access errors |

## 3. Implemented Investigator Screens
1. **OIDC Session & Case List (`/`):** Session-scoped Bearer JWT entry (`sessionStorage`), authorised case table (title, UUID, scope, owner, status), and case creation form requiring written authority and scope.
2. **Case Workspace (`/cases/[caseId]`):** Live overview header (authority, scope, counts) with 6 accessible tabs:
   - **Evidence & Custody:** Two-phase Ingest Wizard (WebCrypto SHA-256 &rarr; reserve &rarr; upload &rarr; finalise), Case Evidence Vault table, Read-Only Hex/ASCII Explorer, Custody Ledger (`CHAIN & SIGS VALID` / `INTEGRITY FAILURE`, uncheckpointed tail count), Legal Hold, Custody Transfer Offer, and Signed Manifest Export.
   - **Jobs & Runs:** Queue allowlisted forensic methods and inspect run statuses, artefact counts, and explicit warnings/errors.
   - **Timeline:** Toggle between **Normalised UTC** and **Original Timestamp**, displaying `Missing TZ (Not Assumed)` badges when timezone offsets are absent.
   - **Findings & Reports:** Draft cited findings linked to verified case artefacts (`observed_fact`, `inference`, `hypothesis`, `unknown`), view peer-review status, and generate Ed25519-signed reports from approved findings only.
   - **Entity Graph:** Accessible provenance table displaying source, relation, target, assertion type (`observed`/`inferred`), confidence, and supporting `artefact_id`.
   - **Local AI Panel:** Bounded case-artefact query with `UNVERIFIED DRAFT ONLY — CLOUD AI DISABLED BY DEFAULT` banner, prompt-injection guard alerts, and cited claims.

## 4. Accessibility & Safety Rules
- **WCAG 2.2 AA Target:** Skip-to-content link, visible `:focus-visible` cyan outlines, `role="alert"` / `role="status"` live regions, keyboard-navigable tables, and `@media (prefers-reduced-motion: reduce)`.
- **Zero Colour-Only Signalling:** Every status badge includes explicit uppercase/descriptive text.
- **Zero Raw HTML Execution:** Artefact previews render exclusively inside React-escaped `<pre>`/`<code>` elements (`0` `dangerouslySetInnerHTML` usages verified by `tools/verify_readiness.py`).
- **Screenshots:** See [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md) for the Playwright capture workflow and backlog.
