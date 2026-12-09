# Independent Investigator Acceptance Testing (UAT) Protocol

**Pre-requisites:** Isolated authorised lab host running ForensicNexus (`docker compose -f infra/docker-compose.yml up --build`) with authorised synthetic/lab fixtures only.

## Acceptance Scenarios
1. **Case & Isolation (`FN-01`):** Owner creates Case A; uninvited User B attempts `GET /api/v1/cases/{case_a_id}` -> verify `404 Not Found`.
2. **Ingest & Integrity (`FN-02`):** Custodian uploads lab EVTX XML via UI Ingest Wizard -> verify SHA-256 matches, status transitions `pending` -> `verified`. Upload a 1-byte altered copy against original expected SHA-256 -> verify `409` and `quarantined` badge.
3. **Custody & Offline Verification (`FN-03`):** Offer custody transfer to Reviewer -> verify non-recipient cannot accept -> recipient accepts. Export signed manifest JSON and run `python tools/verify_manifest.py --manifest manifest.json --evidence-file file.bin` offline -> verify `VERIFIED` exit code 0.
4. **Analysis & Timeline (`FN-04`, `FN-05`):** Queue `windows.evtx` run -> inspect Timeline tab -> toggle UTC vs Original Timestamp -> confirm missing-timezone record displays `Missing TZ (Not Assumed)` with null UTC.
5. **Findings & Signed Report (`FN-06`, `FN-07`):** Examiner drafts cited finding -> confirm self-approval is blocked (`409`) -> independent Reviewer approves -> Owner generates Ed25519-signed report.
6. **Entity Graph & Local AI (`FN-08`):** Inspect Entity Graph accessible table (every edge cites `artefact_id`). Query Local AI panel -> confirm `draft_unverified` badge, citation links, prompt-injection warning on hostile text, and `403` when cloud AI is attempted without policy approval.
7. **Legal Hold & Restore Drill (`FN-09`, `FN-10`):** Place legal hold -> confirm disposition is blocked (`409`). Execute `infra/scripts/run_live_verification.sh` -> confirm clean restore drill pass.

**Investigator Name:** `TBD` | **Date:** `TBD` | **Acceptance Decision:** `Pending Human UAT`
