# Release Notes — ForensicNexus `v0.1.0-alpha`

**Status:** Alpha Pre-Release (`v0.1.0-alpha`, licensed under [Apache-2.0](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/LICENSE)) — **Not Production-Ready.** Suitable for authorised laboratory testing, evaluation, and contributor review only; independent human security, legal/DPO, and DFIR investigator UAT gates remain pending.

## Highlights Verified in CI (`eaf87a8`) & Local Suite (`30 passed, 2 skipped`)
- **Multi-Tenant Security & PostgreSQL 16 `FORCE RLS`:** Verified live in GitHub Actions CI (`backend-tests`) with 10 adversarial checks (non-superuser/`nobypassrls` `app_runtime`, `SET ROLE` escalation block, unscoped pool fail-closed, cross-case & cross-tenant isolation, append-only `UPDATE`/`DELETE` triggers, finding separation `CHECK`, rollback, duplicate custody seq, cross-case composite FK, worker boundaries).
- **S3 Object Lock Evidence Storage:** Verified live on Apache-2.0 **RustFS (`rustfs/rustfs:1.0.7-glibc`)** in CI (`object-lock-validation`), confirming `COMPLIANCE` retention, versioning, multipart streaming, SHA-256 verification, and storage-enforced **`403 Forbidden`** on deletion attempts.
- **Isolated `--network=none` Forensic Sandbox:** Verified live in CI (`forensics-sandbox-validation`) blocking outbound network & rootfs writes, running **3x deterministic YARA** and **3x deterministic Sleuth Kit (`fls`)** on a FAT12 reference image, plus `sandbox_entrypoint.py` SHA-256 enforcement.
- **Cryptographic Custody & Offline Verifiers:** RFC 8785 JCS + SHA-256 chain + Ed25519 signing + key rotation/revocation + external checkpoints + offline `tools/verify_manifest.py` & `tools/verify_report.py --document`.
- **Multi-Page PDF 1.4, OOXML DOCX, HTML, Markdown & JSON Reports:** Word-wrapped, paginated PDF and XML-escaped Unicode DOCX with cryptographically signed document-export bindings.
- **O(1) Bounded-Memory Streaming:** Measured `343.36 MiB/s` (100 MiB) and `318.03 MiB/s` (1 GiB) staging with **`1.01 MiB` peak Python heap**.
- **Investigator UI:** `Next.js 16.5.1` (`0` npm audit vulnerabilities, `0` TypeScript errors, `0` `dangerouslySetInnerHTML`).

## Explicit Alpha Limitations (Must Disclose)
1. **Not Production-Ready / No Accreditation Claimed:** Requires independent security architecture review, DPO/GDPR retention review, and DFIR investigator UAT.
2. **Licence:** Licensed under [Apache License 2.0](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/LICENSE) with [NOTICE](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/NOTICE) and [THIRD_PARTY_NOTICES.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/THIRD_PARTY_NOTICES.md).
3. **Storage Provider Scope:** Live Object Lock tested on RustFS `1.0.7-glibc`; AWS S3 and MinIO live compatibility remain unverified in CI.
4. **Pending External Lab Validations:** Full multi-container Linux production deployment, live Ollama model inference, NIST CFReDS / Digital Corpora disk & memory case studies, and Playwright UI screenshots remain pending a dedicated Linux lab host.
