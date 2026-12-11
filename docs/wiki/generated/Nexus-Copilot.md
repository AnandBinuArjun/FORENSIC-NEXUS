[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Nexus Copilot**

# Nexus Copilot

> Local-first, case-scoped AI drafting assistant with mandatory citations, redaction, and human verification.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Examiners, Security Engineers |
| **Implementation Status** | Implemented (Draft Only) |
| **Validation Level** | Unit & CI Smoke Tested |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `3d7220a` |

---

![Nexus Copilot Local-First AI Assistant](https://raw.githubusercontent.com/AnandBinuArjun/FORENSIC-NEXUS/main/docs/assets/screenshots/08-ai-assistant.png)

*AI Amethyst local-first workspace with bounded artefact selector, redaction preview, and draft_unverified governance boundary.*

- External cloud AI is disabled by default (`CLOUD_AI_ENABLED=false`).
- All responses carry `status: draft_unverified` and `human_review_required: true`.
- AI has zero write, execution, deletion, or finding-approval permissions.
