# Cryptographic Signing & Disaster Recovery Validation (Tasks 7 & 16)

## 1. Cryptographic Signing (`services/api/app/crypto.py`, `signing.py`, `custody.py`)
- **Verified (Automated):** RFC 8785 JCS canonicalisation vectors, NIST SHA-256 vectors, Ed25519 custody & report signing, key rotation preserving historical public keys, key revocation blocking new signatures, and offline verification via `tools/verify_manifest.py` and `tools/verify_report.py` (`tests/test_crypto_and_verifier.py`, `tests/test_phase3_operational.py`).
- **KMS Abstraction Honesty Note:** `HttpKmsSigner` implements the remote digest-only signing boundary and is unit-tested against a mock HTTP endpoint; it is **not** yet validated against a live enterprise HSM or cloud KMS.

## 2. Backup & Disaster Recovery (`tools/restore_drill.py`, `docs/RECOVERY_PROCEDURE.md`)
- **Verified (Local WORM Restore Drill):** `tests/test_restore_drill.py` verified clean restore PASS and 1-byte tampered vault file FAIL (`exit != 0`).
- **Pending:** Full PostgreSQL 16 `pg_dump`/`pg_restore` + RustFS S3 Object Lock bucket replication + application restart drill on a dedicated Linux lab host.
