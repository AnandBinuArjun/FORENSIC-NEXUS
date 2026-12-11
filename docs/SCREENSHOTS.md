# Application Screenshot Gallery

**Creator &amp; Lead Developer:** Anand Binu Arjun ([abarjun.online](https://abarjun.online))  
**Integrity Policy:** ForensicNexus never fabricates screenshots. Every image below is a genuine capture from the live running Next.js `16.5.1` + FastAPI application seeded with authorised synthetic laboratory cases (`LAB-2026-001` &amp; `LAB-2026-002`). SHA-256 hashes are recorded in `docs/assets/screenshots/manifest.json`.

## 01 — OIDC Authentication Portal
![ForensicNexus OIDC Authentication Portal](assets/screenshots/01-login.png)

## 02 — Investigation Command Centre
![ForensicNexus Investigation Command Centre](assets/screenshots/02-dashboard.png)

## 03 — Investigation Canvas (Evidence Vault, Paginated Hex Explorer &amp; Trust Lens)
![ForensicNexus Investigation Canvas](assets/screenshots/03-case-workspace.png)

## 04 — Specialist Examination Runner &amp; Jobs Console
![ForensicNexus Forensic Analysis Jobs Console](assets/screenshots/04-jobs-runs.png)

## 05 — Temporal Intelligence Explorer (UTC / Original &amp; Table Toggle)
![ForensicNexus Temporal Intelligence Explorer](assets/screenshots/05-investigation-timeline.png)

## 06 — Findings, Independent Peer Review &amp; Forensic Report Studio
![ForensicNexus Findings and Report Studio](assets/screenshots/06-findings-reports.png)

## 07 — NEXUS Entity Relationship Graph &amp; Provenance Table
![ForensicNexus Entity Relationship Graph](assets/screenshots/07-entity-graph.png)

## 08 — NEXUS Copilot (Local-First AI Investigation Assistant)
![ForensicNexus Local-First AI Copilot](assets/screenshots/08-ai-assistant.png)

## 09 — Platinum Light Theme (Investigation Canvas &amp; Trust Lens)
![ForensicNexus Platinum Light Theme](assets/screenshots/09-light-theme.png)

## 10 — NEXUS Command Palette (`Ctrl+K`)
![ForensicNexus Command Palette Overlay](assets/screenshots/10-command-palette.png)

## 11 — Mobile Responsive Command Centre (`390 × 844`, `0` Horizontal Overflow)
![ForensicNexus Mobile Command Centre](assets/screenshots/11-mobile-dashboard.png)

## 12 — Connected Cryptographic Custody Ledger &amp; Checkpoints
![ForensicNexus Cryptographic Custody Ledger](assets/screenshots/12-custody-ledger.png)

## 13 — Case Administration (RBAC Memberships &amp; Audit Trail)
![ForensicNexus Case Administration](assets/screenshots/13-case-admin.png)

## 14 — Specialist Forensic Studios &amp; Live Method Validation Register
![ForensicNexus Specialist Forensic Studios](assets/screenshots/14-forensic-studios.png)

## 15 — System Health &amp; Security Posture
![ForensicNexus System Health](assets/screenshots/15-system-health.png)

## Reproduction
```bash
# Headless Microsoft Edge CDP (Windows)
python scripts/documentation/capture_edge_cdp_screenshots.py

# Playwright Chromium E2E (Linux / CI)
python scripts/documentation/capture_screenshots.py --start-dev-api --base-url http://127.0.0.1:3000 --api-url http://127.0.0.1:8000
```
