"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch, CaseItem } from "@/lib/api";
import { useWorkspace } from "@/lib/workspace-context";
import { NexusMark } from "@/components/ui/Icons";
import {
  CopyHashChip,
  EmptyState,
  ErrorAlert,
  mapStatusToTone,
  SkeletonBlock,
  StatusBadge,
} from "@/components/ui/Primitives";

const LIFECYCLE_STAGES = [
  { num: "01", name: "Authorisation" },
  { num: "02", name: "Preservation" },
  { num: "03", name: "Acquisition" },
  { num: "04", name: "Examination" },
  { num: "05", name: "Analysis" },
  { num: "06", name: "Peer Review" },
  { num: "07", name: "Signed Report" },
];

export default function CommandCentrePage() {
  const {
    token,
    identity,
    setSessionToken,
    cases,
    casesLoading,
    refreshCases,
    methods,
    apiHealth,
    dbReady,
    securityPosture,
    pushNotification,
  } = useWorkspace();

  const [draftToken, setDraftToken] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [authority, setAuthority] = useState("");
  const [scope, setScope] = useState("");
  const [retentionDays, setRetentionDays] = useState(365);
  const [creating, setCreating] = useState(false);

  const openCount = useMemo(() => cases.filter((c) => c.status === "open").length, [cases]);
  const validatedMethods = useMemo(
    () => methods.filter((m) => m.validation_status.toLowerCase().includes("validated") && !m.validation_status.toLowerCase().includes("unvalidated")).length,
    [methods],
  );
  const blockedMethods = useMemo(
    () => methods.filter((m) => ["blocked", "unvalidated", "tool_unavailable"].includes(m.validation_status.toLowerCase())).length,
    [methods],
  );

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cases.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.scope.toLowerCase().includes(q) ||
        c.authority.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
      );
    });
  }, [cases, searchQuery, statusFilter]);

  function handleSaveToken(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = draftToken.trim();
    if (!cleaned) return;
    setError(null);
    setSessionToken(cleaned);
    pushNotification({ level: "success", title: "OIDC session initialised", detail: "Token stored in sessionStorage only." });
  }

  async function handleCreateCase(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const created = await apiFetch<CaseItem>("/api/v1/cases", token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          authority: authority.trim(),
          scope: scope.trim(),
          retention_days: retentionDays,
        }),
      });
      setTitle("");
      setAuthority("");
      setScope("");
      pushNotification({
        level: "success",
        title: "Investigation case created",
        detail: `${created.title} (${created.id.slice(0, 8)})`,
      });
      await refreshCases();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create case");
    } finally {
      setCreating(false);
    }
  }

  if (!token) {
    return (
      <div className="auth-portal-wrap">
        <section className="auth-portal-card" aria-labelledby="auth-heading">
          <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", marginBottom: "1.25rem" }}>
            <NexusMark size={42} />
            <div>
              <div className="editorial-kicker" style={{ marginBottom: "0.1rem" }}>
                NEXUS // EVIDENCE INTELLIGENCE STUDIO
              </div>
              <h1 id="auth-heading" style={{ margin: 0, fontSize: "1.3rem", fontWeight: 700 }}>
                Sign in to ForensicNexus
              </h1>
              <p className="card-subtitle">
                OIDC Bearer JWT Authentication &middot; Deny-by-Default Case Isolation
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveToken} style={{ display: "grid", gap: "0.95rem" }}>
            <div>
              <label htmlFor="oidc-token" className="label">
                OIDC Bearer JWT (stored in browser <code>sessionStorage</code> only)
              </label>
              <input
                id="oidc-token"
                type="password"
                className="input mono"
                value={draftToken}
                onChange={(e) => setDraftToken(e.target.value)}
                placeholder="Paste OIDC bearer token..."
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: "100%", padding: "0.62rem 1rem" }}>
              Authenticate &amp; Open Command Centre
            </button>
          </form>

          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", marginTop: "1.3rem", paddingTop: "1rem", borderTop: "1px solid var(--border)" }}>
            <StatusBadge tone="verified">PostgreSQL 16 FORCE RLS</StatusBadge>
            <StatusBadge tone="info">Ed25519 Custody Ledger</StatusBadge>
            <StatusBadge tone="unverified">Cloud AI Disabled by Default</StatusBadge>
          </div>
          <p style={{ margin: "0.85rem 0 0", fontSize: "0.72rem", color: "var(--text-muted)" }}>
            Aligned with ISO/IEC 27037, 27042, NIST SP 800-86, and UK FSR Code design targets. Not formally accredited.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div>
      <header className="editorial-header">
        <div>
          <div className="editorial-kicker">NEXUS // DIGITAL EVIDENCE COMMAND CENTRE</div>
          <h1 id="auth-heading" className="editorial-title">
            Investigation Command Centre
          </h1>
          <p className="card-subtitle">
            Multi-tenant DFIR workstation &middot; Scoped strictly to verified OIDC case memberships
            {identity ? ` (${identity.subject} @ ${identity.tenantId})` : ""}
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
          <StatusBadge tone="verified">OIDC Session Active</StatusBadge>
          <button type="button" className="btn btn-sm" onClick={() => void refreshCases()} disabled={casesLoading}>
            {casesLoading ? "Syncing..." : "Refresh Cases"}
          </button>
          <Link href="/studios" className="btn btn-sm">
            Method Register
          </Link>
        </div>
      </header>

      {/* Operational Metric Strip — backed exclusively by real API data */}
      <div className="kpi-grid" role="region" aria-label="Operational metrics">
        <button
          type="button"
          className="kpi-card kpi-card-interactive"
          onClick={() => setStatusFilter("all")}
          title="Filter to all authorised cases"
        >
          <div className="kpi-label">Authorised Cases</div>
          <div className="kpi-value">{cases.length}</div>
          <div className="kpi-meta">Source: GET /api/v1/cases</div>
        </button>

        <button
          type="button"
          className="kpi-card kpi-ok kpi-card-interactive"
          onClick={() => setStatusFilter("open")}
          title="Filter to open investigations"
        >
          <div className="kpi-label">Open Investigations</div>
          <div className="kpi-value">{openCount}</div>
          <div className="kpi-meta">Click to filter active cases</div>
        </button>

        <Link href="/studios" className="kpi-card kpi-analysis kpi-card-interactive">
          <div className="kpi-label">Validated Methods</div>
          <div className="kpi-value">{validatedMethods}</div>
          <div className="kpi-meta">Source: GET /api/v1/methods</div>
        </Link>

        <Link href="/studios" className="kpi-card kpi-warn kpi-card-interactive">
          <div className="kpi-label">Blocked / Unvalidated</div>
          <div className="kpi-value">{blockedMethods}</div>
          <div className="kpi-meta">Explicitly disclosed engines</div>
        </Link>

        <Link href="/health" className="kpi-card kpi-ai kpi-card-interactive">
          <div className="kpi-label">Control Plane &amp; DB</div>
          <div className="kpi-value" style={{ fontSize: "1.05rem", marginTop: "0.35rem" }}>
            {apiHealth === "healthy" && dbReady === "ready" ? "Operational" : `${apiHealth} / ${dbReady}`}
          </div>
          <div className="kpi-meta">
            {securityPosture
              ? `DB: ${securityPosture.database_engine} · RLS: ${securityPosture.controls.find((c) => c.id === "database_rls")?.status ?? "UNKNOWN"}`
              : "Click for live security posture"}
          </div>
        </Link>
      </div>

      {/* DFIR Evidence Lifecycle Visualisation */}
      <section aria-label="Digital forensic evidence lifecycle" className="lifecycle-strip">
        {LIFECYCLE_STAGES.map((stage) => (
          <div key={stage.num} className="lifecycle-step">
            <div className="lifecycle-step-num">STAGE {stage.num}</div>
            <div className="lifecycle-step-name">{stage.name}</div>
          </div>
        ))}
      </section>

      {error && <ErrorAlert message={error} onRetry={() => void refreshCases()} onDismiss={() => setError(null)} />}

      <div className="grid-2" style={{ gridTemplateColumns: "minmax(0, 1.6fr) minmax(320px, 1fr)" }}>
        <section className="card" aria-labelledby="cases-heading">
          <div className="card-header">
            <div>
              <h2 id="cases-heading" className="card-title">
                Authorised Investigation Workspace
              </h2>
              <p className="card-subtitle">
                Select an investigation to open the Investigation Canvas, Evidence Vault, Custody Ledger, and Studios
              </p>
            </div>
            <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
              <select
                aria-label="Filter by case status"
                className="select"
                style={{ width: "auto", padding: "0.36rem 0.6rem", fontSize: "0.78rem" }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="open">Open</option>
                <option value="closed">Closed</option>
                <option value="archived">Archived</option>
              </select>
              <input
                type="search"
                aria-label="Filter authorised cases"
                className="input"
                style={{ width: "200px", padding: "0.36rem 0.65rem", fontSize: "0.78rem" }}
                placeholder="Search title, scope, UUID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {casesLoading ? (
            <div style={{ display: "grid", gap: "0.6rem" }}>
              <SkeletonBlock height={58} />
              <SkeletonBlock height={58} />
            </div>
          ) : filteredCases.length === 0 ? (
            <EmptyState
              title="No authorised investigations match"
              description={
                cases.length === 0
                  ? "Create your first investigation case with written authority and authorised scope."
                  : "Adjust the status filter or search query to view your authorised cases."
              }
              action={
                statusFilter !== "all" || searchQuery ? (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setStatusFilter("all");
                      setSearchQuery("");
                    }}
                  >
                    Reset Filters
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Investigation Case</th>
                    <th>Authority &amp; Scope</th>
                    <th>Owner</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCases.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <div style={{ fontWeight: 650, color: "var(--text)", marginBottom: "0.25rem" }}>
                          {c.title}
                        </div>
                        <CopyHashChip value={c.id} />
                      </td>
                      <td style={{ color: "var(--text-secondary)", maxWidth: "320px" }}>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{c.authority}</div>
                        <div style={{ marginTop: "0.15rem" }}>{c.scope}</div>
                      </td>
                      <td>
                        <span className="badge">{c.created_by}</span>
                      </td>
                      <td>
                        <StatusBadge tone={mapStatusToTone(c.status)}>{c.status}</StatusBadge>
                      </td>
                      <td>
                        <Link href={`/cases/${c.id}`} className="btn btn-primary btn-sm">
                          Inspect
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div style={{ display: "grid", gap: "0.95rem", alignContent: "start" }}>
          <section className="card" aria-labelledby="create-case-heading" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <div>
                <h2 id="create-case-heading" className="card-title">
                  New Investigation Case
                </h2>
                <p className="card-subtitle">Written authority and retention schedule required</p>
              </div>
            </div>
            <form onSubmit={handleCreateCase} style={{ display: "grid", gap: "0.78rem" }}>
              <div>
                <label htmlFor="case-title" className="label">
                  Case Title
                </label>
                <input
                  id="case-title"
                  className="input"
                  required
                  placeholder="e.g. IR-2026-014 — Endpoint & Cloud Review"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="case-authority" className="label">
                  Written Authority / Legal Basis
                </label>
                <input
                  id="case-authority"
                  className="input"
                  required
                  value={authority}
                  onChange={(e) => setAuthority(e.target.value)}
                  placeholder="e.g. Incident Response Charter IR-2026-004"
                />
              </div>
              <div>
                <label htmlFor="case-scope" className="label">
                  Authorised Scope
                </label>
                <textarea
                  id="case-scope"
                  className="textarea"
                  rows={3}
                  required
                  placeholder="Specify authorised systems, accounts, and date range..."
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="case-retention" className="label">
                  Default Retention (Days)
                </label>
                <input
                  id="case-retention"
                  type="number"
                  min={1}
                  max={36500}
                  className="input"
                  value={retentionDays}
                  onChange={(e) => setRetentionDays(Number(e.target.value))}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={creating}>
                {creating ? "Creating..." : "Create Investigation Case"}
              </button>
            </form>
          </section>

          <section className="card" aria-labelledby="engine-availability-heading" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <div>
                <h2 id="engine-availability-heading" className="card-title">
                  Forensic Engine Availability
                </h2>
                <p className="card-subtitle">Live status from /api/v1/methods register</p>
              </div>
              <Link href="/studios" className="btn btn-sm">
                View All ({methods.length})
              </Link>
            </div>
            {methods.length === 0 ? (
              <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", margin: 0 }}>
                Method register unavailable while API is offline.
              </p>
            ) : (
              <div style={{ display: "grid", gap: "0.35rem" }}>
                {methods.slice(0, 6).map((m) => (
                  <div key={m.method_id} className="posture-row">
                    <div>
                      <div style={{ color: "var(--text)", fontWeight: 600, fontSize: "0.79rem" }}>{m.method_id}</div>
                      <div className="mono" style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>
                        {m.tool_name} ({m.tool_version})
                      </div>
                    </div>
                    <StatusBadge tone={mapStatusToTone(m.validation_status)}>{m.validation_status}</StatusBadge>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
