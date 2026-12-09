# Application Screenshot Gallery

> [!IMPORTANT]
> **Screenshot Integrity Policy:** ForensicNexus never fabricates screenshots. All screenshots must be captured from a live authorised demonstration instance using `scripts/documentation/capture_screenshots.py` at `1920 x 1080` viewport with zero personal data, credentials, or confidential evidence. Because Playwright and Docker are not installed on the current Windows build host, live captures are queued in the documentation backlog below.

## Screenshot Catalogue & Capture Status

| # | Screen | Route / Tab | Status | Target File |
|---|---|---|---|---|
| 1 | Authentication Portal & Case List | `/` | **Pending Playwright Host** | `docs/assets/screenshots/01_cases_auth.png` |
| 2 | Case Overview & Workspace Header | `/cases/{id}` | **Pending Playwright Host** | `docs/assets/screenshots/02_case_overview.png` |
| 3 | Evidence Ingest Wizard | `/cases/{id}` (Evidence tab) | **Pending Playwright Host** | `docs/assets/screenshots/03_evidence_ingest.png` |
| 4 | Evidence Vault & Read-Only Hex/ASCII Explorer | `/cases/{id}` (Evidence tab) | **Pending Playwright Host** | `docs/assets/screenshots/04_evidence_explorer.png` |
| 5 | Chain-of-Custody Ledger & Manifest Export | `/cases/{id}` (Evidence tab) | **Pending Playwright Host** | `docs/assets/screenshots/05_custody_ledger.png` |
| 6 | Jobs & Allowlisted Forensic Runs Console | `/cases/{id}` (Runs tab) | **Pending Playwright Host** | `docs/assets/screenshots/06_jobs_runs.png` |
| 7 | Interactive Timeline (UTC / Original Toggle) | `/cases/{id}` (Timeline tab) | **Pending Playwright Host** | `docs/assets/screenshots/07_timeline.png` |
| 8 | Cited Findings & Signed Report Builder | `/cases/{id}` (Findings tab) | **Pending Playwright Host** | `docs/assets/screenshots/08_findings_reports.png` |
| 9 | Entity Graph (Accessible Provenance Table) | `/cases/{id}` (Graph tab) | **Pending Playwright Host** | `docs/assets/screenshots/09_entity_graph.png` |
| 10 | Local-First AI Drafting & Redaction Panel | `/cases/{id}` (AI tab) | **Pending Playwright Host** | `docs/assets/screenshots/10_local_ai_panel.png` |
| 11–22 | Dedicated Disk, Memory, Threat Intel, Admin, Audit Log Screens | Planned dedicated views | **Planned / Consolidated in Case Tabs** | Recorded in `docs/audits/DOCUMENTATION_AUDIT.md` |

## How to Capture Genuine Screenshots
On a host with Python 3.12+, Node 22+, and Playwright (`pip install playwright && playwright install chromium`):
```bash
python scripts/documentation/capture_screenshots.py --base-url http://127.0.0.1:3000 --api-url http://127.0.0.1:8000
```
The script seeds a clearly labelled synthetic demonstration case, captures 1920&times;1080 PNG screenshots into `docs/assets/screenshots/`, and writes `docs/assets/screenshots/manifest.json` with SHA-256 hashes, viewport, route, and timestamp metadata.
