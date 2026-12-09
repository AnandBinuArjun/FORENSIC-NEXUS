# Frequently Asked Questions (FAQ)

### Is ForensicNexus certified or legally accredited?
**No.** Design is informed by ISO/IEC 27037/27041/27042/27043, ISO/IEC 17025, NIST SP 800-86, and the UK FSR Code of Practice, but alignment is not accreditation. Organisations must validate methods independently for their jurisdiction.

### Does ForensicNexus send evidence to cloud AI providers?
**No, by default.** `AI_MODE=local` and `CLOUD_AI_ENABLED=false` are enforced globally and per case. Cloud AI requests return `403 Forbidden` unless both global and per-case owner approvals are explicitly configured.

### Can AI approve forensic findings or modify evidence?
**No.** AI has zero write, execution, deletion, or approval permissions. All AI output is marked `draft_unverified` and requires human investigator verification.

### Why does cross-case access return `404` instead of `403`?
Returning `404 Not Found` for non-members prevents authenticated attackers from probing whether a `case_id` UUID exists in another investigation or tenant.
