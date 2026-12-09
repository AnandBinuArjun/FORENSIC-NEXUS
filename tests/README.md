# tests — Automated Verification Suite

- `test_crypto_and_verifier.py`: RFC 8785 JCS, SHA-256, Ed25519, offline CLI verifier.
- `test_api_phase1.py`: OIDC, RBAC/404, idempotency, streaming ingest, WORM lock, custody, legal holds, SQL RLS & OpenAPI static checks.
- `test_phases_2_to_5.py`: EVTX 3x determinism, strict timezone normalisation, ZIP traversal guard, Cloud/PCAP/Static PE/OT adapters, findings peer review, signed reports, entity graph, adversarial AI tests.
- `test_restore_drill.py`: Automated `tools/restore_drill.py` positive & tamper verification.
- `test_postgres_rls.py`: Live PostgreSQL 16 `app_runtime` RLS isolation (runs when `POSTGRES_TEST_URL` is set).

Run locally: `python -m pytest tests -v`.
