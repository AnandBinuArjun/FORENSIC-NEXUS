[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Case Management**

# Case Management

> Multi-tenant case creation, written authority, RBAC memberships, and audit trails.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Investigators, Case Owners, Auditors |
| **Implementation Status** | Implemented |
| **Validation Level** | CI & Browser Validated |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `93ca66f` |

---

![Command Centre Case Management](https://raw.githubusercontent.com/AnandBinuArjun/FORENSIC-NEXUS/main/docs/assets/screenshots/02-dashboard.png)

*Investigation Command Centre with status filtering, full UUID copy chips, and case creation.*

![Case Administration RBAC and Audit Log](https://raw.githubusercontent.com/AnandBinuArjun/FORENSIC-NEXUS/main/docs/assets/screenshots/13-case-admin.png)

*Case Administration tab managing 5 RBAC roles and append-only case audit records.*

## Case Roles

- `owner`: Governance, membership grants, legal holds, disposition, signed reports.
- `custodian`: Evidence reserve, streaming upload, finalisation, custody transfers.
- `examiner`: Queue allowlisted runs, inspect read-only previews, draft findings, query local AI.
- `reviewer`: Independently approve/reject findings (`reviewer != author`).
- `auditor`: Read custody chains and audit trails (blocked from raw `/preview` by default).
