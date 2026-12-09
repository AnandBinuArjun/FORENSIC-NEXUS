-- ForensicNexus Phases 2-5 Schema Extensions: Reports, Entity Graph, and AI Governance
-- All tenant/case tables enforce FORCE ROW LEVEL SECURITY for app_runtime.

CREATE TABLE reports (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    template_version text NOT NULL DEFAULT '1.0',
    title text NOT NULL,
    created_by text NOT NULL,
    finding_ids jsonb NOT NULL,
    content jsonb NOT NULL,
    manifest_hash text NOT NULL CHECK (manifest_hash ~ '^[0-9a-f]{64}$'),
    signature bytea NOT NULL,
    key_id text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, case_id, id),
    FOREIGN KEY (tenant_id, case_id) REFERENCES cases(tenant_id, id)
);

CREATE TABLE entity_nodes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    entity_type text NOT NULL,
    label text NOT NULL,
    attributes jsonb NOT NULL DEFAULT '{}',
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, case_id, entity_type, label),
    FOREIGN KEY (tenant_id, case_id) REFERENCES cases(tenant_id, id)
);

CREATE TABLE entity_edges (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    source_node_id uuid NOT NULL REFERENCES entity_nodes(id),
    target_node_id uuid NOT NULL REFERENCES entity_nodes(id),
    relation text NOT NULL,
    artefact_id uuid NOT NULL,
    assertion_type text NOT NULL CHECK (assertion_type IN ('observed', 'inferred')),
    confidence numeric(3,2) NOT NULL DEFAULT 1.00 CHECK (confidence >= 0 AND confidence <= 1),
    created_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (tenant_id, case_id, artefact_id) REFERENCES artefacts(tenant_id, case_id, id)
);

CREATE TABLE case_ai_policies (
    case_id uuid PRIMARY KEY,
    tenant_id uuid NOT NULL,
    cloud_ai_approved boolean NOT NULL DEFAULT false,
    approved_provider text,
    approved_region text,
    approved_by text,
    lawful_basis_ref text,
    approved_at timestamptz,
    FOREIGN KEY (tenant_id, case_id) REFERENCES cases(tenant_id, id)
);

CREATE TABLE ai_audit_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    actor text NOT NULL,
    provider text NOT NULL,
    model_version text NOT NULL,
    prompt_template_hash text NOT NULL CHECK (prompt_template_hash ~ '^[0-9a-f]{64}$'),
    retrieved_artefact_ids jsonb NOT NULL,
    policy_decision text NOT NULL CHECK (policy_decision IN ('allowed_local', 'allowed_cloud', 'denied_policy', 'denied_scope')),
    response_hash text NOT NULL CHECK (response_hash ~ '^[0-9a-f]{64}$'),
    redaction_applied boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (tenant_id, case_id) REFERENCES cases(tenant_id, id)
);

DO $$
DECLARE t text;
BEGIN
    FOREACH t IN ARRAY ARRAY['reports','entity_nodes','entity_edges','case_ai_policies','ai_audit_logs']
    LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
        EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
        EXECUTE format(
            'CREATE POLICY %I_case_isolation ON %I FOR ALL TO app_runtime USING (app_is_case_member(tenant_id, case_id)) WITH CHECK (app_is_case_member(tenant_id, case_id))',
            t, t
        );
    END LOOP;
END $$;

CREATE TRIGGER trg_ai_audit_logs_append_only
    BEFORE UPDATE OR DELETE ON ai_audit_logs
    FOR EACH ROW EXECUTE FUNCTION prevent_update_delete();

GRANT SELECT, INSERT, UPDATE ON reports, entity_nodes, entity_edges, case_ai_policies TO app_runtime;
GRANT SELECT, INSERT ON ai_audit_logs TO app_runtime;
