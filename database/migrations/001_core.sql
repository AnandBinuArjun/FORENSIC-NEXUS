-- ForensicNexus Core PostgreSQL Schema (Phase 0/1)
-- Requires PostgreSQL 15+ and non-superuser runtime role (see 002_rls_and_governance.sql).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE tenants (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE cases (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES tenants(id),
    title text NOT NULL,
    authority text NOT NULL,
    scope text NOT NULL DEFAULT '',
    retention_days integer NOT NULL DEFAULT 365 CHECK (retention_days > 0),
    status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'archived')),
    created_by text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, id)
);

CREATE TABLE memberships (
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    subject text NOT NULL,
    role text NOT NULL CHECK (role IN ('owner', 'custodian', 'examiner', 'reviewer', 'auditor')),
    granted_by text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (case_id, subject, role),
    FOREIGN KEY (tenant_id, case_id) REFERENCES cases(tenant_id, id)
);

CREATE INDEX idx_memberships_subject ON memberships (subject, tenant_id, case_id);

CREATE TABLE evidence (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    source jsonb NOT NULL,
    upload_session_id uuid NOT NULL DEFAULT gen_random_uuid(),
    expected_sha256 text CHECK (expected_sha256 IS NULL OR expected_sha256 ~ '^[0-9a-f]{64}$'),
    expected_size_bytes bigint CHECK (expected_size_bytes IS NULL OR expected_size_bytes >= 0),
    sha256 text CHECK (sha256 IS NULL OR sha256 ~ '^[0-9a-f]{64}$'),
    size_bytes bigint CHECK (size_bytes IS NULL OR size_bytes >= 0),
    object_key text,
    object_version text,
    quarantine_key text,
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'quarantined', 'disposed')),
    legal_hold boolean NOT NULL DEFAULT false,
    retain_until timestamptz,
    current_custodian text NOT NULL,
    created_by text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    verified_at timestamptz,
    UNIQUE (tenant_id, case_id, id),
    FOREIGN KEY (tenant_id, case_id) REFERENCES cases(tenant_id, id),
    CHECK (
        status <> 'verified'
        OR (sha256 IS NOT NULL AND size_bytes IS NOT NULL AND object_version IS NOT NULL AND object_key IS NOT NULL)
    )
);

CREATE INDEX idx_evidence_case_status ON evidence (tenant_id, case_id, status);

CREATE TABLE custody_events (
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    evidence_id uuid NOT NULL,
    seq bigint NOT NULL CHECK (seq > 0),
    schema_version text NOT NULL DEFAULT '1.0',
    payload jsonb NOT NULL,
    prev_hash text NOT NULL CHECK (prev_hash ~ '^[0-9a-f]{64}$'),
    event_hash text NOT NULL CHECK (event_hash ~ '^[0-9a-f]{64}$'),
    signature bytea NOT NULL,
    key_id text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (evidence_id, seq),
    FOREIGN KEY (tenant_id, case_id, evidence_id) REFERENCES evidence(tenant_id, case_id, id)
);

CREATE TABLE runs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    evidence_id uuid NOT NULL,
    method_id text NOT NULL,
    method_version text NOT NULL DEFAULT '1.0.0',
    idempotency_key text NOT NULL,
    status text NOT NULL CHECK (status IN ('queued', 'running', 'completed', 'partial', 'failed', 'dead_letter')),
    manifest jsonb NOT NULL DEFAULT '{}',
    created_by text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    completed_at timestamptz,
    UNIQUE (tenant_id, case_id, id),
    UNIQUE (tenant_id, case_id, idempotency_key),
    FOREIGN KEY (tenant_id, case_id, evidence_id) REFERENCES evidence(tenant_id, case_id, id)
);

CREATE TABLE artefacts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    run_id uuid NOT NULL,
    locator jsonb NOT NULL,
    payload jsonb NOT NULL,
    digest text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, case_id, id),
    FOREIGN KEY (tenant_id, case_id, run_id) REFERENCES runs(tenant_id, case_id, id)
);

CREATE TABLE events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    artefact_id uuid NOT NULL,
    original_time text,
    utc_time timestamptz,
    uncertainty jsonb NOT NULL DEFAULT '{}',
    event_type text NOT NULL,
    FOREIGN KEY (tenant_id, case_id, artefact_id) REFERENCES artefacts(tenant_id, case_id, id)
);

CREATE TABLE findings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    author text NOT NULL,
    reviewer text,
    status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved', 'rejected')),
    body jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    reviewed_at timestamptz,
    UNIQUE (tenant_id, case_id, id),
    FOREIGN KEY (tenant_id, case_id) REFERENCES cases(tenant_id, id),
    CHECK (status <> 'approved' OR (reviewer IS NOT NULL AND reviewer <> author))
);

CREATE TABLE finding_sources (
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    finding_id uuid NOT NULL,
    artefact_id uuid NOT NULL,
    PRIMARY KEY (finding_id, artefact_id),
    FOREIGN KEY (tenant_id, case_id, finding_id) REFERENCES findings(tenant_id, case_id, id),
    FOREIGN KEY (tenant_id, case_id, artefact_id) REFERENCES artefacts(tenant_id, case_id, id)
);

CREATE TABLE outbox (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    topic text NOT NULL,
    idempotency_key text NOT NULL,
    payload jsonb NOT NULL,
    attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    last_error text,
    created_at timestamptz NOT NULL DEFAULT now(),
    published_at timestamptz,
    dead_lettered_at timestamptz,
    UNIQUE (topic, idempotency_key),
    FOREIGN KEY (tenant_id, case_id) REFERENCES cases(tenant_id, id)
);

CREATE INDEX idx_outbox_pending ON outbox (created_at) WHERE published_at IS NULL AND dead_lettered_at IS NULL;

-- Fail closed until role-specific policies are applied in 002_rls_and_governance.sql.
DO $$
DECLARE t text;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'tenants','cases','memberships','evidence','custody_events',
        'runs','artefacts','events','findings','finding_sources','outbox'
    ]
    LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
        EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    END LOOP;
END $$;
