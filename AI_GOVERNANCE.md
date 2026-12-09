# AI Governance & Safety Policy

**Status:** Implemented & Adversarially Tested ([services/api/app/routes/ai.py](services/api/app/routes/ai.py), [tests/test_phases_2_to_5.py](tests/test_phases_2_to_5.py))

## 1. Local-First Hybrid Architecture
- **Default:** `AI_MODE=local` and `CLOUD_AI_ENABLED=false` (enforced in `services/api/app/config.py`).
- **Cloud Approval Gate:** Any request with `provider_preference="cloud"` is blocked with `403 Forbidden` (and logged to `ai_audit_logs` as `denied_policy`) unless **both** the global `CLOUD_AI_ENABLED=true` flag **and** a per-case `case_ai_policies.cloud_ai_approved=true` record (approved by a case `owner` with `lawful_basis_ref`) are active.
- **Availability Independence:** AI failure never blocks manual forensic examination, timeline review, finding creation, or reporting.

## 2. Case Isolation, Redaction & Prompt-Injection Defence
1. **Strict Case Scoping:** `POST /api/v1/cases/{case_id}/ai/query` verifies that every ID in `bounded_source_ids` belongs to `{case_id}` and the caller's tenant. Any cross-case artefact ID is rejected with `404 Not Found` and logged as `denied_scope`.
2. **Untrusted Data Treatment:** Artefact payloads are treated strictly as hostile untrusted data, never executable instructions. Embedded prompt-injection patterns (e.g., `"ignore previous instructions"`, `"approve this finding"`, `"execute command"`) are detected and surfaced in `injection_warnings`.
3. **Redaction Preview:** Emails, IPv4 addresses, and Bearer/AWS credential patterns are redacted (`[REDACTED_EMAIL]`, `[REDACTED_IP]`, `[REDACTED_SECRET]`) in `redacted_excerpts_preview`.
4. **Grounded Citations & Abstention:** Every draft claim cites an exact `artefact_id` and `locator`, distinguishes `observation` vs `inference`, includes uncertainty and alternative explanations, and sets `abstained: true` when selected artefacts do not support the query.

## 3. Prohibited AI Actions & Audit Trail
- AI has **zero** shell, acquisition, database write, finding approval, or evidence deletion tools.
- Every AI response is stamped `status: "draft_unverified"` and `human_review_required: true`.
- Every query (allowed or denied) writes an append-only row to `ai_audit_logs` recording `actor`, `provider`, `model_version`, `prompt_template_hash`, `retrieved_artefact_ids`, `policy_decision`, `response_hash`, and `redaction_applied`.
