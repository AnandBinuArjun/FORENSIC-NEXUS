-- ForensicNexus Governance, Custody Extensions, Append-Only Triggers, and Membership-Aware RLS
-- Never grant BYPASSRLS or SUPERUSER to app_runtime.

CREATE TABLE idempotency_keys (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    case_id uuid,
    actor text NOT NULL,
    operation text NOT NULL,
    idempotency_key text NOT NULL,
    request_hash text NOT NULL CHECK (request_hash ~ '^[0-9a-f]{64}$'),
    response_status integer NOT NULL,
    response_body jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (actor, case_id, operation, idempotency_key)
);

CREATE TABLE custody_transfers (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    evidence_id uuid NOT NULL,
    from_custodian text NOT NULL,
    to_custodian text NOT NULL,
    reason text NOT NULL,
    status text NOT NULL DEFAULT 'offered' CHECK (status IN ('offered', 'accepted', 'rejected', 'cancelled')),
    offered_at timestamptz NOT NULL DEFAULT now(),
    resolved_at timestamptz,
    resolved_by text,
    FOREIGN KEY (tenant_id, case_id, evidence_id) REFERENCES evidence(tenant_id, case_id, id)
);

CREATE TABLE custody_checkpoints (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    evidence_id uuid NOT NULL,
    last_seq bigint NOT NULL CHECK (last_seq > 0),
    head_event_hash text NOT NULL CHECK (head_event_hash ~ '^[0-9a-f]{64}$'),
    checkpoint_hash text NOT NULL CHECK (checkpoint_hash ~ '^[0-9a-f]{64}$'),
    signature bytea NOT NULL,
    key_id text NOT NULL,
    external_ref text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (tenant_id, case_id, evidence_id) REFERENCES evidence(tenant_id, case_id, id)
);

CREATE TABLE evidence_holds (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    evidence_id uuid NOT NULL,
    reason text NOT NULL,
    placed_by text NOT NULL,
    placed_at timestamptz NOT NULL DEFAULT now(),
    release_requested_by text,
    release_approved_by text,
    released_at timestamptz,
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'release_pending', 'released')),
    FOREIGN KEY (tenant_id, case_id, evidence_id) REFERENCES evidence(tenant_id, case_id, id),
    CHECK (status <> 'released' OR (release_requested_by IS NOT NULL AND release_approved_by IS NOT NULL AND release_requested_by <> release_approved_by))
);

CREATE TABLE disposition_requests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    evidence_id uuid NOT NULL,
    reason text NOT NULL,
    requested_by text NOT NULL,
    approved_by text,
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'executed', 'rejected')),
    storage_confirmation text,
    created_at timestamptz NOT NULL DEFAULT now(),
    executed_at timestamptz,
    FOREIGN KEY (tenant_id, case_id, evidence_id) REFERENCES evidence(tenant_id, case_id, id),
    CHECK (status <> 'executed' OR (approved_by IS NOT NULL AND approved_by <> requested_by AND storage_confirmation IS NOT NULL))
);

CREATE TABLE audit_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    case_id uuid,
    actor text NOT NULL,
    action text NOT NULL,
    resource_type text NOT NULL,
    resource_id text NOT NULL,
    outcome text NOT NULL CHECK (outcome IN ('allowed', 'denied', 'error')),
    metadata jsonb NOT NULL DEFAULT '{}',
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE method_register (
    method_id text NOT NULL,
    method_version text NOT NULL,
    tool_name text NOT NULL,
    tool_version text NOT NULL,
    supported_formats jsonb NOT NULL DEFAULT '[]',
    limitations text NOT NULL DEFAULT '',
    validation_status text NOT NULL DEFAULT 'unvalidated' CHECK (validation_status IN ('unvalidated', 'validated', 'deprecated')),
    reviewer text,
    approved_at timestamptz,
    PRIMARY KEY (method_id, method_version)
);

-- Enable & Force RLS on new tenant/case tables
DO $$
DECLARE t text;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'idempotency_keys','custody_transfers','custody_checkpoints',
        'evidence_holds','disposition_requests','audit_logs'
    ]
    LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
        EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    END LOOP;
END $$;

-- Append-only enforcement triggers
CREATE OR REPLACE FUNCTION prevent_update_delete()
RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'Table % is append-only; % is prohibited', TG_TABLE_NAME, TG_OP;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_custody_events_append_only
    BEFORE UPDATE OR DELETE ON custody_events
    FOR EACH ROW EXECUTE FUNCTION prevent_update_delete();

CREATE TRIGGER trg_custody_checkpoints_append_only
    BEFORE UPDATE OR DELETE ON custody_checkpoints
    FOR EACH ROW EXECUTE FUNCTION prevent_update_delete();

CREATE TRIGGER trg_audit_logs_append_only
    BEFORE UPDATE OR DELETE ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION prevent_update_delete();

-- Helper functions for RLS evaluation
CREATE OR REPLACE FUNCTION app_is_case_member(p_tenant_id uuid, p_case_id uuid)
RETURNS boolean AS $$
BEGIN
    IF current_setting('app.service_role', true) = 'worker' THEN
        RETURN true;
    END IF;
    IF p_tenant_id::text IS DISTINCT FROM current_setting('app.current_tenant_id', true) THEN
        RETURN false;
    END IF;
    RETURN EXISTS (
        SELECT 1
        FROM memberships m
        WHERE m.tenant_id = p_tenant_id
          AND m.case_id = p_case_id
          AND m.subject = current_setting('app.current_subject', true)
    );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Non-owner runtime role (idempotent creation)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
        CREATE ROLE app_runtime NOINHERIT LOGIN;
    END IF;
END $$;

GRANT USAGE ON SCHEMA public TO app_runtime;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO app_runtime;
REVOKE UPDATE, DELETE ON custody_events, custody_checkpoints, audit_logs FROM app_runtime;
GRANT DELETE ON idempotency_keys TO app_runtime;

-- Membership-aware RLS Policies
CREATE POLICY tenants_member_select ON tenants
    FOR SELECT TO app_runtime
    USING (
        current_setting('app.service_role', true) = 'worker'
        OR id::text = current_setting('app.current_tenant_id', true)
    );

CREATE POLICY tenants_insert ON tenants
    FOR INSERT TO app_runtime
    WITH CHECK (id::text = current_setting('app.current_tenant_id', true));

CREATE POLICY cases_member_policy ON cases
    FOR ALL TO app_runtime
    USING (
        tenant_id::text = current_setting('app.current_tenant_id', true)
        AND (
            app_is_case_member(tenant_id, id)
            OR created_by = current_setting('app.current_subject', true)
        )
    )
    WITH CHECK (tenant_id::text = current_setting('app.current_tenant_id', true));

CREATE POLICY memberships_member_policy ON memberships
    FOR ALL TO app_runtime
    USING (
        tenant_id::text = current_setting('app.current_tenant_id', true)
        AND (
            subject = current_setting('app.current_subject', true)
            OR app_is_case_member(tenant_id, case_id)
        )
    )
    WITH CHECK (tenant_id::text = current_setting('app.current_tenant_id', true));

-- Uniform policy for case-scoped tables
DO $$
DECLARE t text;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'evidence','custody_events','runs','artefacts','events',
        'findings','finding_sources','outbox','custody_transfers',
        'custody_checkpoints','evidence_holds','disposition_requests'
    ]
    LOOP
        EXECUTE format(
            'CREATE POLICY %I_case_isolation ON %I FOR ALL TO app_runtime USING (app_is_case_member(tenant_id, case_id)) WITH CHECK (app_is_case_member(tenant_id, case_id))',
            t, t
        );
    END LOOP;
END $$;

CREATE POLICY idempotency_actor_policy ON idempotency_keys
    FOR ALL TO app_runtime
    USING (
        tenant_id::text = current_setting('app.current_tenant_id', true)
        AND actor = current_setting('app.current_subject', true)
    )
    WITH CHECK (
        tenant_id::text = current_setting('app.current_tenant_id', true)
        AND actor = current_setting('app.current_subject', true)
    );

CREATE POLICY audit_logs_tenant_policy ON audit_logs
    FOR SELECT TO app_runtime
    USING (
        tenant_id::text = current_setting('app.current_tenant_id', true)
        AND (case_id IS NULL OR app_is_case_member(tenant_id, case_id))
    );

CREATE POLICY audit_logs_insert_policy ON audit_logs
    FOR INSERT TO app_runtime
    WITH CHECK (tenant_id::text = current_setting('app.current_tenant_id', true));
