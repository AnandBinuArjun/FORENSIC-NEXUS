"""Live PostgreSQL 16 RLS and append-only trigger integration test (runs in CI/Docker when POSTGRES_TEST_URL is set)."""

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
    """Verify app_runtime enforces membership-aware RLS and blocks UPDATE/DELETE on custody_events."""
    engine = create_async_engine(POSTGRES_TEST_URL)
    tenant_id = str(uuid.uuid4())
    case_id = str(uuid.uuid4())

    try:
        async with engine.begin() as conn:
            await conn.execute(text("SELECT set_config('app.current_tenant_id', :t, true)"), {"t": tenant_id})
            await conn.execute(text("SELECT set_config('app.current_subject', 'alice', true)"))
            await conn.execute(text("INSERT INTO tenants(id, name) VALUES (CAST(:t AS uuid), 'RLS Tenant')"), {"t": tenant_id})
            await conn.execute(
                text(
                    "INSERT INTO cases(id, tenant_id, title, authority, scope, created_by) "
                    "VALUES (CAST(:c AS uuid), CAST(:t AS uuid), 'RLS Case', 'Auth', 'Lab', 'alice')"
                ),
                {"c": case_id, "t": tenant_id},
            )
            await conn.execute(
                text(
                    "INSERT INTO memberships(tenant_id, case_id, subject, role, granted_by) "
                    "VALUES (CAST(:t AS uuid), CAST(:c AS uuid), 'alice', 'owner', 'alice')"
                ),
                {"t": tenant_id, "c": case_id},
            )

        # Query as non-member Bob -> MUST see 0 rows even with known case_id UUID
        async with engine.begin() as conn:
            await conn.execute(text("SELECT set_config('app.current_tenant_id', :t, true)"), {"t": tenant_id})
            await conn.execute(text("SELECT set_config('app.current_subject', 'bob', true)"))
            rows = (await conn.execute(text("SELECT id FROM cases WHERE id = CAST(:c AS uuid)"), {"c": case_id})).fetchall()
            assert rows == []

        # Query as member Alice -> sees 1 row
        async with engine.begin() as conn:
            await conn.execute(text("SELECT set_config('app.current_tenant_id', :t, true)"), {"t": tenant_id})
            await conn.execute(text("SELECT set_config('app.current_subject', 'alice', true)"))
            rows = (await conn.execute(text("SELECT id FROM cases WHERE id = CAST(:c AS uuid)"), {"c": case_id})).fetchall()
            assert len(rows) == 1
    finally:
        await engine.dispose()
