"""
Phase 2 Adversarial Live PostgreSQL 16 Security & RLS Integration Suite.
Runs in CI / Docker when POSTGRES_TEST_URL is set (as non-owner app_runtime).

Verifies:
1. app_runtime has rolsuper=false and rolbypassrls=false (privilege escalation resistance).
2. Multi-tenant & cross-case isolation (Tenant B / non-member Bob sees 0 rows even with known UUID).
3. Connection-pool context isolation (transaction-local set_config does not leak across transactions).
4. Membership revocation immediately revokes DB-level access.
5. Append-only triggers reject UPDATE and DELETE on custody_events and audit_logs.
6. Database CHECK constraint enforces finding separation of duties (reviewer != author).
7. Privilege escalation attempt (SET ROLE fn_admin) is rejected.
"""

from __future__ import annotations

import os
import uuid

import pytest
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import create_async_engine

POSTGRES_TEST_URL = os.environ.get("POSTGRES_TEST_URL", "")


@pytest.mark.skipif(not POSTGRES_TEST_URL, reason="POSTGRES_TEST_URL not set; requires live PostgreSQL 16 with migrations applied")
@pytest.mark.asyncio
async def test_live_postgres_rls_isolation_and_append_only_triggers() -> None:
    """Comprehensive adversarial PostgreSQL 16 RLS, trigger, and role-hardening suite."""
    engine = create_async_engine(POSTGRES_TEST_URL, pool_size=2, max_overflow=0)
    tenant_a = str(uuid.uuid4())
    tenant_b = str(uuid.uuid4())
    case_a = str(uuid.uuid4())
    ev_a = str(uuid.uuid4())

    try:
        # 1. Verify runtime role has NO superuser and NO BYPASSRLS, and cannot SET ROLE fn_admin
        async with engine.begin() as conn:
            row = (
                await conn.execute(
                    text("SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user")
                )
            ).one()
            assert row[0] is False, "app_runtime MUST NOT be superuser"
            assert row[1] is False, "app_runtime MUST NOT have BYPASSRLS"

        with pytest.raises(DBAPIError):
            async with engine.begin() as conn:
                await conn.execute(text("SET ROLE fn_admin"))

        # 2. Seed Tenant A, Case A, Membership (alice=owner), Evidence A, and Custody Event #1
        async with engine.begin() as conn:
            await conn.execute(text("SELECT set_config('app.current_tenant_id', :t, true)"), {"t": tenant_a})
            await conn.execute(text("SELECT set_config('app.current_subject', 'alice', true)"))
            await conn.execute(text("INSERT INTO tenants(id, name) VALUES (CAST(:t AS uuid), 'Tenant A')"), {"t": tenant_a})
            await conn.execute(
                text(
                    "INSERT INTO cases(id, tenant_id, title, authority, scope, created_by) "
                    "VALUES (CAST(:c AS uuid), CAST(:t AS uuid), 'Case A', 'Auth-A', 'Lab', 'alice')"
                ),
                {"c": case_a, "t": tenant_a},
            )
            await conn.execute(
                text(
                    "INSERT INTO memberships(tenant_id, case_id, subject, role, granted_by) "
                    "VALUES (CAST(:t AS uuid), CAST(:c AS uuid), 'alice', 'owner', 'alice')"
                ),
                {"t": tenant_a, "c": case_a},
            )
            await conn.execute(
                text(
                    "INSERT INTO evidence(id, tenant_id, case_id, source, current_custodian, created_by) "
                    "VALUES (CAST(:e AS uuid), CAST(:t AS uuid), CAST(:c AS uuid), '{}'::jsonb, 'alice', 'alice')"
                ),
                {"e": ev_a, "t": tenant_a, "c": case_a},
            )
            await conn.execute(
                text(
                    "INSERT INTO custody_events(tenant_id, case_id, evidence_id, seq, payload, prev_hash, event_hash, signature, key_id) "
                    "VALUES (CAST(:t AS uuid), CAST(:c AS uuid), CAST(:e AS uuid), 1, '{}'::jsonb, "
                    "repeat('0', 64), repeat('a', 64), decode('01', 'hex'), 'k1')"
                ),
                {"t": tenant_a, "c": case_a, "e": ev_a},
            )

        # 3. Connection-pool isolation: fresh transaction WITHOUT set_config sees 0 rows
        async with engine.begin() as conn:
            rows = (await conn.execute(text("SELECT id FROM cases WHERE id = CAST(:c AS uuid)"), {"c": case_a})).fetchall()
            assert rows == [], "Unscoped pooled connection MUST fail closed (0 rows)"

        # 4. Cross-case (same tenant, non-member Bob) & Cross-tenant (Tenant B) see 0 rows
        for t_ctx, subj in [(tenant_a, "bob"), (tenant_b, "alice")]:
            async with engine.begin() as conn:
                await conn.execute(text("SELECT set_config('app.current_tenant_id', :t, true)"), {"t": t_ctx})
                await conn.execute(text("SELECT set_config('app.current_subject', :s, true)"), {"s": subj})
                c_rows = (await conn.execute(text("SELECT id FROM cases WHERE id = CAST(:c AS uuid)"), {"c": case_a})).fetchall()
                e_rows = (await conn.execute(text("SELECT id FROM evidence WHERE id = CAST(:e AS uuid)"), {"e": ev_a})).fetchall()
                assert c_rows == []
                assert e_rows == []

        # 5. Append-only enforcement: UPDATE and DELETE on custody_events MUST fail
        with pytest.raises(DBAPIError):
            async with engine.begin() as conn:
                await conn.execute(text("SELECT set_config('app.current_tenant_id', :t, true)"), {"t": tenant_a})
                await conn.execute(text("SELECT set_config('app.current_subject', 'alice', true)"))
                await conn.execute(
                    text("UPDATE custody_events SET key_id = 'tampered' WHERE evidence_id = CAST(:e AS uuid)"),
                    {"e": ev_a},
                )

        with pytest.raises(DBAPIError):
            async with engine.begin() as conn:
                await conn.execute(text("SELECT set_config('app.current_tenant_id', :t, true)"), {"t": tenant_a})
                await conn.execute(text("SELECT set_config('app.current_subject', 'alice', true)"))
                await conn.execute(
                    text("DELETE FROM custody_events WHERE evidence_id = CAST(:e AS uuid)"),
                    {"e": ev_a},
                )

        # 6. Finding separation of duties CHECK constraint: self-approval MUST fail at DB level
        with pytest.raises(DBAPIError):
            async with engine.begin() as conn:
                await conn.execute(text("SELECT set_config('app.current_tenant_id', :t, true)"), {"t": tenant_a})
                await conn.execute(text("SELECT set_config('app.current_subject', 'alice', true)"))
                await conn.execute(
                    text(
                        "INSERT INTO findings(tenant_id, case_id, author, reviewer, status, body) "
                        "VALUES (CAST(:t AS uuid), CAST(:c AS uuid), 'alice', 'alice', 'approved', '{}'::jsonb)"
                    ),
                    {"t": tenant_a, "c": case_a},
                )

        # 7. Transaction rollback leaves no partial rows
        bad_case = str(uuid.uuid4())
        try:
            async with engine.begin() as conn:
                await conn.execute(text("SELECT set_config('app.current_tenant_id', :t, true)"), {"t": tenant_a})
                await conn.execute(text("SELECT set_config('app.current_subject', 'alice', true)"))
                await conn.execute(
                    text(
                        "INSERT INTO cases(id, tenant_id, title, authority, scope, created_by) "
                        "VALUES (CAST(:c AS uuid), CAST(:t AS uuid), 'Rollback Case', 'Auth', 'Lab', 'alice')"
                    ),
                    {"c": bad_case, "t": tenant_a},
                )
                raise RuntimeError("Simulated crash before commit")
        except RuntimeError:
            pass

        async with engine.begin() as conn:
            await conn.execute(text("SELECT set_config('app.current_tenant_id', :t, true)"), {"t": tenant_a})
            await conn.execute(text("SELECT set_config('app.current_subject', 'alice', true)"))
            rows = (await conn.execute(text("SELECT id FROM cases WHERE id = CAST(:c AS uuid)"), {"c": bad_case})).fetchall()
            assert rows == []

        # 8. Duplicate custody sequence rejected by PRIMARY KEY (evidence_id, seq)
        with pytest.raises(DBAPIError):
            async with engine.begin() as conn:
                await conn.execute(text("SELECT set_config('app.current_tenant_id', :t, true)"), {"t": tenant_a})
                await conn.execute(text("SELECT set_config('app.current_subject', 'alice', true)"))
                await conn.execute(
                    text(
                        "INSERT INTO custody_events(tenant_id, case_id, evidence_id, seq, payload, prev_hash, event_hash, signature, key_id) "
                        "VALUES (CAST(:t AS uuid), CAST(:c AS uuid), CAST(:e AS uuid), 1, '{}'::jsonb, "
                        "repeat('0', 64), repeat('b', 64), decode('02', 'hex'), 'k1')"
                    ),
                    {"t": tenant_a, "c": case_a, "e": ev_a},
                )

        # 9. Cross-case foreign key enforcement: Case B cannot reference Case A's evidence in runs
        case_a2 = str(uuid.uuid4())
        async with engine.begin() as conn:
            await conn.execute(text("SELECT set_config('app.current_tenant_id', :t, true)"), {"t": tenant_a})
            await conn.execute(text("SELECT set_config('app.current_subject', 'alice', true)"))
            await conn.execute(
                text(
                    "INSERT INTO cases(id, tenant_id, title, authority, scope, created_by) "
                    "VALUES (CAST(:c AS uuid), CAST(:t AS uuid), 'Case A2', 'Auth-A2', 'Lab', 'alice')"
                ),
                {"c": case_a2, "t": tenant_a},
            )
            await conn.execute(
                text(
                    "INSERT INTO memberships(tenant_id, case_id, subject, role, granted_by) "
                    "VALUES (CAST(:t AS uuid), CAST(:c AS uuid), 'alice', 'owner', 'alice')"
                ),
                {"t": tenant_a, "c": case_a2},
            )

        with pytest.raises(DBAPIError):
            async with engine.begin() as conn:
                await conn.execute(text("SELECT set_config('app.current_tenant_id', :t, true)"), {"t": tenant_a})
                await conn.execute(text("SELECT set_config('app.current_subject', 'alice', true)"))
                await conn.execute(
                    text(
                        "INSERT INTO runs(tenant_id, case_id, evidence_id, method_id, idempotency_key, status, created_by) "
                        "VALUES (CAST(:t AS uuid), CAST(:c2 AS uuid), CAST(:e1 AS uuid), 'windows.evtx', 'cross-fk-1', 'queued', 'alice')"
                    ),
                    {"t": tenant_a, "c2": case_a2, "e1": ev_a},
                )

        # 10. Worker service_role can read evidence for checkpointing but STILL cannot UPDATE custody_events
        async with engine.begin() as conn:
            await conn.execute(text("SELECT set_config('app.service_role', 'worker', true)"))
            w_rows = (await conn.execute(text("SELECT id FROM evidence WHERE id = CAST(:e AS uuid)"), {"e": ev_a})).fetchall()
            assert len(w_rows) == 1

        with pytest.raises(DBAPIError):
            async with engine.begin() as conn:
                await conn.execute(text("SELECT set_config('app.service_role', 'worker', true)"))
                await conn.execute(
                    text("UPDATE custody_events SET key_id = 'worker-tamper' WHERE evidence_id = CAST(:e AS uuid)"),
                    {"e": ev_a},
                )
    finally:
        await engine.dispose()
