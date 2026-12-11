# Upgrade, Migration & Rollback Runbook

**Status:** Operational Runbook (`v0.1.0-alpha` — Staging Drill Pending)  
**Scope:** PostgreSQL 16 schema migrations, API/Worker/Web container upgrades, Ed25519 signing key rotation, and safe rollback without modifying original forensic evidence.

## 1. Non-Negotiable Upgrade Invariants

1. **Zero Evidence Mutation:** Upgrades MUST NEVER modify, re-upload, or delete objects in the immutable evidence bucket (`EVIDENCE_BUCKET`).
2. **Append-Only Custody Preservation:** Upgrades MUST NEVER alter historical `custody_events`, `custody_checkpoints`, or `audit_logs` rows.
3. **Preserved Offline Verification:** Rotating signing keys MUST retain all historical public keys so previously exported reports remain verifiable via `tools/verify_report.py`.
4. **Fail-Closed Startup:** Production containers validate `ENVIRONMENT=production` security invariants (`services/api/app/config.py`) before serving traffic.

## 2. Pre-Upgrade Checklist

1. **Quiesce Worker Outbox:** Confirm no `analysis.run` or `custody.checkpoint` jobs are actively executing (`SELECT count(*) FROM outbox WHERE published_at IS NULL AND dead_lettered_at IS NULL;`).
2. **Database Backup:** Take a consistent logical snapshot (`pg_dump --format=custom --no-owner`) and record its SHA-256 digest.
3. **Checkpoint & Key Metadata Backup:** Verify `checkpoint_prod_data` volume backup and confirm KMS/signing public-key archive is accessible.
4. **Release Artefact Verification:** Verify container image digests and Git commit SHA against release notes and CycloneDX SBOM (`sbom/forensicnexus-sbom.cdx.json`).
5. **Staging Verification:** Execute the exact upgrade sequence on a staging replica before touching production.

## 3. Forward Upgrade Procedure

1. Drain incoming write traffic at `tls-ingress` (maintenance mode or graceful drain).
2. Stop `worker-orchestrator` and `api` containers.
3. Apply forward-only SQL migrations in `database/migrations/` inside a transaction and verify `FORCE ROW LEVEL SECURITY` remains enabled on all tenant-scoped tables:
   ```sql
   SELECT relname, relrowsecurity, relforcerowsecurity
   FROM pg_class
   WHERE relname IN ('cases', 'memberships', 'evidence', 'custody_events', 'runs', 'artefacts', 'events', 'findings', 'reports');
   ```
4. Deploy new `api`, `worker-orchestrator`, `worker-forensics-sandbox`, and `web` container images.
5. Verify `/healthz`, `/readyz`, and authenticated `GET /api/v1/system/security-posture` (confirming `database_rls=VERIFIED`, `evidence_storage=VERIFIED`, `custody_signing=VERIFIED`).
6. Re-enable ingress traffic and monitor error rates, outbox lag, and audit log writes.

## 4. Rollback Procedure

1. **Application-Only Rollback (No Breaking Schema Change):**
   - Stop new `api`, `worker-orchestrator`, and `web` containers.
   - Redeploy the previous pinned image digests.
   - Verify `/readyz` and `GET /api/v1/system/security-posture`.
2. **Schema-Breaking Rollback:**
   - Stop `api` and `worker-orchestrator`.
   - Restore the pre-upgrade PostgreSQL backup (`pg_restore`) into a clean database instance.
   - **Important:** Do not delete newly acquired evidence objects from the WORM bucket; reconcile any post-backup evidence records using the append-only custody checkpoints and vault object inventory.
   - Redeploy the previous pinned container digests and run `tools/verify_manifest.py` against active case chains.

## 5. Signing Key Rotation Procedure

1. Provision a new Ed25519 key pair in KMS/HSM with a distinct `KMS_KEY_ID` (never reuse `local-ed25519-v1`).
2. Retain all previous public keys in the key verification registry (`public_keys`) and mark compromised keys in `revoked_key_ids` only if revocation is required.
3. Update `KMS_KEY_ID` and `CUSTODY_SIGNING_PRIVATE_KEY_B64` via the secret manager and restart `api` and `worker-orchestrator`.
4. Confirm `GET /api/v1/system/security-posture` reflects the new `active_signing_key_id` and that both historical and newly signed reports pass `tools/verify_report.py`.
