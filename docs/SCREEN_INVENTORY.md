# ForensicNexus — Application Screen Inventory

**Creator &amp; Lead Developer:** Anand Binu Arjun ([abarjun.online](https://abarjun.online))  
**Implementation:** Next.js `16.5.1`, React `19.0.0`, TypeScript `5.7.3` (`apps/web`)

| Screen / View | Route / Tab | Implementation Status | Screenshot Evidence |
| :--- | :--- | :--- | :--- |
| **OIDC Authentication Portal** | `/` (unauthenticated) | **Implemented &amp; Verified** | `docs/assets/screenshots/01-login.png` |
| **Investigation Command Centre** | `/` (authenticated) | **Implemented &amp; Verified** | `docs/assets/screenshots/02-dashboard.png` |
| **Investigation Canvas (Evidence Vault, Paginated Hex Explorer &amp; Trust Lens)** | `/cases/[caseId]` (`Evidence &amp; Hex`) | **Implemented &amp; Verified** | `docs/assets/screenshots/03-case-workspace.png` |
| **Connected Cryptographic Custody Ledger &amp; Checkpoints** | `/cases/[caseId]` (`Custody Ledger`) | **Implemented &amp; Verified** | `docs/assets/screenshots/12-custody-ledger.png` |
| **Specialist Examination Runner &amp; Jobs Console** | `/cases/[caseId]` (`Jobs &amp; Runs`) | **Implemented &amp; Verified** | `docs/assets/screenshots/04-jobs-runs.png` |
| **Temporal Intelligence Explorer (Spine + Accessible Table)** | `/cases/[caseId]` (`Timeline`) | **Implemented &amp; Verified** | `docs/assets/screenshots/05-investigation-timeline.png` |
| **Findings, Independent Peer Review &amp; Report Studio (5 Exports)** | `/cases/[caseId]` (`Findings &amp; Reports`) | **Implemented &amp; Verified** | `docs/assets/screenshots/06-findings-reports.png` |
| **NEXUS Entity Relationship Graph (SVG + Focus Mode + Table)** | `/cases/[caseId]` (`Entity Graph`) | **Implemented &amp; Verified** | `docs/assets/screenshots/07-entity-graph.png` |
| **NEXUS Copilot (Local-First AI Assistant)** | `/cases/[caseId]` (`Nexus Copilot`) | **Implemented &amp; Verified** | `docs/assets/screenshots/08-ai-assistant.png` |
| **Case Administration (RBAC Memberships &amp; Audit Trail)** | `/cases/[caseId]` (`Case Admin`) | **Implemented &amp; Verified** | `docs/assets/screenshots/13-case-admin.png` |
| **Specialist Forensic Studios &amp; Live Method Validation Register** | `/studios` | **Implemented &amp; Verified** | `docs/assets/screenshots/14-forensic-studios.png` |
| **System Health &amp; Security Posture (`/healthz`, `/readyz`, WORM Disclosure)** | `/health` | **Implemented &amp; Verified** | `docs/assets/screenshots/15-system-health.png` |
| **Platinum Light Theme (Investigation Canvas)** | `/cases/[caseId]` (`data-theme="light"`) | **Implemented &amp; Verified** | `docs/assets/screenshots/09-light-theme.png` |
| **NEXUS Command Palette (`Ctrl+K`)** | Global (`AppShell.tsx`) | **Implemented &amp; Verified** | `docs/assets/screenshots/10-command-palette.png` |
| **Mobile Responsive Command Centre &amp; Drawer (`390×844`)** | `/` (`mobile`) | **Implemented &amp; Verified** | `docs/assets/screenshots/11-mobile-dashboard.png` |
| **Live Volatility 3 Memory Dump Execution** | `/studios` (`memory.volatility3`) | **Blocked (Explicitly Disclosed)** | Shown honestly as `unvalidated`/`blocked` |
