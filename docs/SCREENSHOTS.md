# Application Screenshot Gallery

**Creator &amp; Lead Developer:** Anand Binu Arjun ([abarjun.online](https://abarjun.online))  
**Integrity Policy:** ForensicNexus never fabricates screenshots. Every image below is a genuine `1920 × 1080` capture from the live running Next.js `16.5.1` + FastAPI application seeded with authorised synthetic laboratory cases (`LAB-2026-001` &amp; `LAB-2026-002`). SHA-256 hashes are automatically validated on every commit by `scripts/documentation/validate_assets.py` against `docs/assets/screenshots/manifest.json`.

## 01 — OIDC Authentication Portal &amp; Case Creation
![ForensicNexus OIDC Authentication Portal](assets/screenshots/01-login.png)

## 02 — Authenticated Case Dashboard
![ForensicNexus Authenticated Case Dashboard](assets/screenshots/02-dashboard.png)

## 03 — Evidence Vault, Hex/ASCII Explorer &amp; Chain-of-Custody Ledger
![ForensicNexus Evidence Vault, Hex Explorer, and Chain of Custody](assets/screenshots/03-case-workspace.png)

## 04 — Allowlisted Forensic Analysis Jobs Console
![ForensicNexus Forensic Analysis Jobs Console](assets/screenshots/04-jobs-runs.png)

## 05 — Interactive Investigation Timeline (UTC / Original Toggle)
![ForensicNexus Interactive Investigation Timeline](assets/screenshots/05-investigation-timeline.png)

## 06 — Cited Findings, Peer Review &amp; Signed Forensic Reports
![ForensicNexus Findings and Signed Reports](assets/screenshots/06-findings-reports.png)

## 07 — Entity Relationship Graph (Accessible Provenance Table)
![ForensicNexus Entity Relationship Graph](assets/screenshots/07-entity-graph.png)

## 08 — Local-First AI Investigation Assistant &amp; Redaction Panel
![ForensicNexus Local-First AI Drafting Panel](assets/screenshots/08-ai-assistant.png)

## Unimplemented / Blocked Views (Not Fabricated)
- **Memory Forensics Workspace:** Pending Volatility 3 (`vol`) + OS symbol tables and an authorised reference memory dump (Case 03 remains `Blocked`).
- **Dedicated Admin / Audit Views:** Consolidated into API/PostgreSQL append-only audit logs and planned for post-alpha UI milestones.

## Reproduction
```bash
# Headless Microsoft Edge CDP (Windows)
python scripts/documentation/capture_edge_cdp_screenshots.py

# Playwright Chromium E2E (Linux / CI)
python scripts/documentation/capture_screenshots.py --start-dev-api --base-url http://127.0.0.1:3000 --api-url http://127.0.0.1:8000
```
