# Chain-of-Custody Protocol

**Status:** Implemented & Verified (Automated + Offline CLI Verifier)

## 1. Custody Event Model & Cryptographic Chaining
Every custody state transition (`acquired`, `verified`, `quarantined`, `analyzed`, `transfer_offered`, `transfer_accepted`, `transfer_rejected`, `exported`, `hold_placed`, `hold_release_requested`, `hold_released`, `disposition_requested`, `disposed`) appends an immutable row to `custody_events`:

1. **Canonicalisation:** Envelope `{schema_version, tenant_id, case_id, evidence_id, seq, prev_hash, payload}` is canonicalised using **RFC 8785 (JSON Canonicalization Scheme — JCS)** (`services/api/app/crypto.py`).
2. **Hash Chaining:** `event_hash = SHA-256(JCS(envelope))`. Genesis (`seq = 1`) uses `prev_hash = "0" * 64`. Per-evidence appends are serialised with `SELECT ... FOR UPDATE` on PostgreSQL.
3. **Digital Signature:** `event_hash` is signed with **Ed25519** using a managed signing key (`key_id`).
4. **Database Append-Only Enforcement:** PostgreSQL trigger `trg_custody_events_append_only` (`BEFORE UPDATE OR DELETE`) rejects all modifications and deletions.

## 2. External Signed Checkpoints
A hash chain inside a single database cannot alone defeat a privileged DBA rewrite. Therefore, every custody append writes a transactional `outbox(topic='custody.checkpoint')` event. The worker re-verifies the vault object digest and custody chain, signs a `CustodyCheckpoint` with Ed25519, and persists it to an independent external checkpoint store (`CHECKPOINT_DIR` / restricted WORM bucket). Custody reads report `uncheckpointed_tail_count` explicitly.

## 3. Two-Step Custody Transfers
Transfers require explicit offer and recipient acceptance (`POST /transfers` &rarr; `POST /transfers/{transfer_id}/accept`). Only the designated `to_custodian` may accept or reject (`403` otherwise). A rejected transfer leaves `current_custodian` unchanged.

## 4. Legal Holds & Dual-Approval Disposition
- Active `legal_hold = true` or unexpired `retain_until` blocks disposition (`409 Conflict`).
- Hold release and disposition each require **two distinct owners** (`requested_by != approved_by`). Disposition records explicit storage confirmation.

## 5. Offline Independent Manifest Verification
Export a signed manifest via `POST /api/v1/cases/{case_id}/evidence/{evidence_id}/export-manifest` and verify offline without API or database access:

```bash
python tools/verify_manifest.py --manifest exported_manifest.json --evidence-file evidence.bin
```

Expected output on clean manifest: `VERIFIED: <N> custody events, <M> checkpoints, uncheckpointed_tail=<K>` (exit code `0`). Any tampered byte, altered payload, broken `prev_hash`, or invalid Ed25519 signature exits with code `1`.

> [!NOTE]
> Cryptographic hashes prove byte consistency from acquisition onward; they do not prove the truthfulness or lawful origin of the underlying source data.
