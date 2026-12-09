# Data Protection, Retention Policy & DPIA Template

**Status:** Drafted for Deployment Controller / DPO Review (Not Legal Advice; No Accreditation Claimed)  
**Applicable Frameworks:** UK GDPR / Data Protection Act 2018 (verify local jurisdiction before operational use)

## 1. Lawful Basis & Purpose Limitation
- Investigations must record written authority and explicit scope on case creation (`cases.authority`, `cases.scope`) before any evidence is acquired.
- Evidence collection is restricted to authorised corporate investigations and lab research. Covert collection and unauthorised device unlocking are prohibited (`PRD.md`).

## 2. Data Minimisation & Audit Privacy
- `audit_logs` and `ai_audit_logs` store actor, action, resource IDs, policy decisions, and SHA-256 hashes — never raw evidence bytes or full prompts/responses.
- AI redaction (`services/api/app/routes/ai.py`) strips emails, IPv4 addresses, and credential patterns before preview/egress.
- External cloud AI is disabled globally (`CLOUD_AI_ENABLED=false`) and per case (`case_ai_policies.cloud_ai_approved=false`) until explicit controller approval and lawful basis reference are recorded.

## 3. Retention, Legal Hold & Disposition Schedule
| State | Retention Rule | Enforcement Mechanism |
|---|---|---|
| Active Investigation | Case default `retention_days` (default 365 days) sets `evidence.retain_until` at ingest. | Vault WORM lock (`LocalWormVault` / S3 Object Lock). |
| Legal Hold Active | Overrides retention expiry; blocks all disposition attempts (`409 Conflict`). | `evidence.legal_hold = true` + `evidence_holds` table; release requires **two distinct owners** (`POST /hold/release`). |
| Authorised Disposition | Permitted only after `retain_until` expires AND no active legal hold exists. | Dual approval by **two distinct owners** (`POST /dispose`); storage confirmation recorded in `custody_events`. |

## 4. DPIA Screening & Sign-Off (Human Controller Required)
- [ ] Lawful basis documented for target deployment organisation
- [ ] Retention schedule approved by Legal / Compliance
- [ ] Cross-border transfer assessment completed (N/A if air-gapped / local-only)
- **Reviewer / DPO Name:** `TBD` | **Date:** `TBD` | **Decision:** `Pending`
