# Prioritised Implementation Backlog (Hardening & Completion)

1. **[P0 — Phase 1] Vault Security Remediation (`services/api/app/vault.py`):**
   - Replace `str.startswith` with `Path.is_relative_to`, add symlink rejection, atomic `"xb"` exclusive writes, version-substitution protection, and `LocalDevVault` honesty naming.
   - Implement `S3ObjectLockVault` (SigV4 signing, versioning, `COMPLIANCE` retention, legal holds, SSE-AES256, `ETag`/`x-amz-version-id`, disposition checks) and wire `VAULT_BACKEND=s3` in `main.py`.
   - Add `tests/test_vault_security.py` covering every remediation.
2. **[P0 — Phase 2] Adversarial PostgreSQL 16 RLS Suite (`tests/test_postgres_rls.py`):**
   - Multi-tenant, connection-pool context isolation, membership revocation, transaction rollback, append-only `UPDATE`/`DELETE` rejection, legal-hold/finding `CHECK` constraints, and `SET ROLE` escalation rejection.
3. **[P0 — Phase 3] Production Docker Hardening (`infra/docker-compose.prod.yml`):**
   - Mandatory secrets, `ENVIRONMENT=production`, `AUTH_MODE=oidc`, `VAULT_BACKEND=s3`, TLS reverse proxy, Object Lock bucket bootstrap, migration service, resource limits, internal networks, and isolated parser worker separation.
4. **[P1 — Phase 5–8] Forensic Parser Extensions (`services/worker/adapters/`):**
   - Browser SQLite (`browser.sqlite`), Windows artefacts (`windows.artefacts` — LNK, Recycle Bin `$I`, PowerShell/RDP/Auth), extended Cloud/Email/OT (VPC Flow, GuardDuty, Entra ID, M365, MBOX, SPF/DKIM/DMARC, MQTT, CAN bus).
5. **[P1 — Phase 10] Real Ollama Integration (`services/api/app/routes/ai.py`):**
   - Local Ollama `/api/generate` client with timeout, strict server-side citation verification, and automatic safe fallback.
6. **[P1 — Phase 12] Report Export & Offline Report Verifier (`tools/verify_report.py`):**
   - Standalone offline report signature & manifest verifier + structured printable export endpoint.
7. **[P2 — External Host Required]:** Live Docker stack startup on Linux host, NIST CFReDS / Digital Corpora external binary validation, Playwright screenshot capture, and independent human sign-offs.
