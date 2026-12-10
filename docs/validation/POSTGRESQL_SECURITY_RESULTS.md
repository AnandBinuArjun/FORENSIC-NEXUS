# Live PostgreSQL 16 Security Results (Task 6)

**Database Engine:** PostgreSQL `16.6-alpine` (GitHub Actions CI `backend-tests`)  
**Runtime Role:** Non-owner `app_runtime` (`rolsuper=false`, `rolbypassrls=false`)  
**Test Suite:** `tests/test_postgres_rls.py`

## Verified Controls (Passed Live on `412bd12` in CI)
1. `app_runtime` is non-superuser and has `BYPASSRLS = false`.
2. Privilege escalation attempt (`SET ROLE fn_admin`) rejected by PostgreSQL.
3. Unscoped pooled connection without `set_config(...)` fails closed (`0` rows).
4. Cross-case (same tenant, non-member Bob) and cross-tenant (`SEC-07` fixed in `app_is_case_member`) return `0` rows even with known UUIDs.
5. Append-only triggers & grants reject `UPDATE` and `DELETE` on `custody_events`.
6. Database `CHECK` constraint rejects self-approved finding (`reviewer = author`).
7. Transaction rollback leaves zero partial rows.
8. Duplicate custody sequence `(evidence_id, seq)` rejected by `PRIMARY KEY`.
9. Cross-case composite FK `(tenant_id, case_id, evidence_id)` rejects linking Case A evidence into Case B `runs`.
10. Background worker (`app.service_role = 'worker'`) can read evidence for checkpointing while still blocked from `UPDATE` on `custody_events`.
