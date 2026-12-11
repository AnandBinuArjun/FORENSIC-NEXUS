[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Developer Guide & Forensic Adapter Rules**

# Developer Guide & Forensic Adapter Rules

> Repository layout, strict coding standards, and safe adapter authoring rules.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Contributors, Engineers |
| **Implementation Status** | Active Standard |
| **Validation Level** | Enforced in CI |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `4da7015` |

---

# Engineering Agent Rules & Contributor Guardrails

**Status:** Mandatory Policy for Human Engineers and AI Coding Agents

## 1. Core Mandate
Read `PRD.md`, `SECURITY.md`, `FORENSIC_METHODOLOGY.md`, `EVIDENCE_SCHEMA.md`, `CHAIN_OF_CUSTODY.md`, `AI_GOVERNANCE.md`, and `contracts/openapi.json` before modifying code or schemas. Implement one verified vertical slice at a time.

## 2. Integrity & Honesty Rules (Prohibited Behaviours)
- **Never** invent evidence, forensic findings, screenshots, benchmarks, test outcomes, compliance certifications, or tool availability.
- **Never** mark skipped or unexecuted tests as passed, and never disable tests to pass CI.
- **Never** use live customer/employee data or unauthorised public targets in tests or fixtures.
- **Never** publish secrets, private signing keys, `.env` files, or unlicensed third-party fixtures.
- Mark unimplemented or host-blocked features explicitly as `Unvalidated` or `Blocked`.

## 3. Forensic & Secure Coding Standards
- **Typed Code:** Strict Python type annotations (`services/api`, `services/worker`, `tools/`) and strict TypeScript (`apps/web/tsconfig.json`).
- **No Shell Interpolation:** Never invoke `shell=True` or interpolate evidence paths into shell strings. Use argument arrays (`subprocess.run([...], shell=False)`), resource limits, and allowlisted tools.
- **Read-Only Originals:** Never mount original evidence writable in workers; verify SHA-256 before analysis.
- **Hostile Data Handling:** Treat all artefact text and filenames as untrusted hostile data (no `dangerouslySetInnerHTML`, reject archive `..` traversal and symlinks).
- **Least Privilege & RLS:** Never bypass PostgreSQL `FORCE ROW LEVEL SECURITY`, retention locks, or legal holds for convenience. Never grant `BYPASSRLS` to `app_runtime`.
- **AI Boundaries:** External AI is disabled by default (`CLOUD_AI_ENABLED=false`). AI has zero write, execution, or approval permissions.

## 4. Definition of Done & Human Escalation Gates
Every engineering change must include:
1. Automated unit, integration, and negative tests executed with actual commands and results recorded.
2. Migration, threat-model, and documentation updates (`docs/METHOD_REGISTER.md`, `docs/TEST_TRACEABILITY.md`, `docs/ADRS.md`).
3. **Mandatory Human Review Gate** before merging or deploying changes affecting: custody cryptography, PostgreSQL RLS, authentication/authorisation, evidence deletion/disposition, or external AI egress.
