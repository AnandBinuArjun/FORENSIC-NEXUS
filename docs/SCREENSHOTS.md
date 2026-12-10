# Application Screenshot Gallery

**Creator &amp; Lead Developer:** Anand Binu Arjun ([abarjun.online](https://abarjun.online))  
**Integrity Policy:** ForensicNexus never fabricates screenshots. Every image below is captured from the live running Next.js `16.5.1` application with zero credentials, personal data, or confidential evidence.

## 01 — OIDC Authentication Portal &amp; Case Creation Workspace

![ForensicNexus OIDC Authentication Portal and Case Creation Workspace](assets/screenshots/01-login.png)

- **Route:** `/`
- **Viewport:** `1920 × 1080`
- **Git Commit:** `35ec1cb` (`v0.1.0-alpha`)
- **Capture Method:** Headless Microsoft Edge (`--headless=new`) against live Next.js `16.5.1` production build
- **SHA-256:** `f98e196532c259ff149532bae3f75e82bec79b99f40069d9e9d49b78a2e163ea`

## CI Playwright Screenshot Artifacts (`e2e-playwright`)

Authenticated workspace captures (`02-dashboard.png`, `03-case-workspace.png`) are automatically generated and verified with zero uncaught page errors by the `e2e-playwright` GitHub Actions job ([Run 48462462748](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/runs/48462462748), artifact `playwright-screenshots`). Full metadata is maintained in `docs/assets/screenshots/manifest.json`.

## Screenshot Capture Status Catalogue

| # | Screen | Route / Tab | Status | Provenance |
|---:|---|---|---|---|
| 1 | OIDC Authentication Portal &amp; Case Creation | `/` | **Captured &amp; Committed** | `docs/assets/screenshots/01-login.png` |
| 2 | Authenticated Case Dashboard | `/` | **Captured in CI Artifact** | Run `48462462748` (`02-dashboard.png`) |
| 3 | Investigation Case Workspace | `/cases/{id}` | **Captured in CI Artifact** | Run `48462462748` (`03-case-workspace.png`) |
| 4–10 | Evidence Ingest, Explorer/Hex, Custody, Runs, Timeline, Findings, Graph, AI Tabs | `/cases/{id}` (tabs) | **Consolidated in Case Workspace** | Automated Playwright expansion queued |
| 11–22 | Dedicated Disk, Memory, Threat Intel, Admin Views | Planned / Consolidated | **Planned** | Recorded in `docs/audits/DOCUMENTATION_AUDIT.md` |

## Reproduction
```bash
python scripts/documentation/capture_screenshots.py --start-dev-api --base-url http://127.0.0.1:3000 --api-url http://127.0.0.1:8000
```
