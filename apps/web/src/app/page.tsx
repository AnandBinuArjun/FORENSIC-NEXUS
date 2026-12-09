"use client";

import React, { useEffect, useState } from "react";
import { apiFetch, CaseItem } from "@/lib/api";

export default function CasesPage() {
  const [token, setToken] = useState<string>("");
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [authority, setAuthority] = useState("");
  const [scope, setScope] = useState("");
  const [retentionDays, setRetentionDays] = useState(365);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const saved = window.sessionStorage.getItem("fn_bearer_token") ?? "";
    setToken(saved);
  }, []);

  async function loadCases(activeToken: string) {
    if (!activeToken) {
      setCases([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<CaseItem[]>("/api/v1/cases", activeToken);
      setCases(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load cases");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) {
      void loadCases(token);
    }
  }, [token]);

  function handleSaveToken(e: React.FormEvent) {
    e.preventDefault();
    window.sessionStorage.setItem("fn_bearer_token", token.trim());
    void loadCases(token.trim());
  }

  async function handleCreateCase(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      await apiFetch<CaseItem>("/api/v1/cases", token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          authority,
          scope,
          retention_days: retentionDays,
        }),
      });
      setTitle("");
      setAuthority("");
      setScope("");
      await loadCases(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create case");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div>
      <section className="card" aria-labelledby="auth-heading">
        <h1 id="auth-heading" style={{ marginTop: 0, fontSize: "1.1rem" }}>
          OIDC Session Authentication
        </h1>
        <form onSubmit={handleSaveToken} style={{ display: "flex", gap: "0.75rem", alignItems: "end", flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 360px" }}>
            <label htmlFor="oidc-token" className="label">
              OIDC Bearer JWT (stored in sessionStorage only)
            </label>
            <input
              id="oidc-token"
              type="password"
              className="input mono"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste OIDC bearer token..."
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Authenticate &amp; Load Cases
          </button>
        </form>
      </section>

      {error && (
        <div role="alert" className="alert alert-error">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="grid-2">
        <section className="card" aria-labelledby="cases-heading">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 id="cases-heading" style={{ marginTop: 0, fontSize: "1.1rem" }}>
              Authorised Cases
            </h2>
            <button type="button" className="btn" onClick={() => void loadCases(token)} disabled={!token || loading}>
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>
          {!token ? (
            <p style={{ color: "var(--text-muted)" }}>Enter an OIDC Bearer token above to query authorised cases.</p>
          ) : loading ? (
            <p style={{ color: "var(--text-muted)" }}>Querying API...</p>
          ) : cases.length === 0 ? (
            <p style={{ color: "var(--text-muted)" }}>No authorised cases found for this principal.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Scope</th>
                    <th>Owner</th>
                    <th>Status</th>
                    <th>Open</th>
                  </tr>
                </thead>
                <tbody>
                  {cases.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.title}</strong>
                        <div className="mono" style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>
                          {c.id}
                        </div>
                      </td>
                      <td>{c.scope}</td>
                      <td>{c.created_by}</td>
                      <td>
                        <span className="badge badge-ok">{c.status}</span>
                      </td>
                      <td>
                        <a href={`/cases/${c.id}`} className="btn btn-primary">
                          Inspect
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card" aria-labelledby="create-case-heading">
          <h2 id="create-case-heading" style={{ marginTop: 0, fontSize: "1.1rem" }}>
            Create Investigation Case
          </h2>
          <form onSubmit={handleCreateCase} style={{ display: "grid", gap: "0.75rem" }}>
            <div>
              <label htmlFor="case-title" className="label">Case Title</label>
              <input id="case-title" className="input" required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <label htmlFor="case-authority" className="label">Written Authority / Legal Basis</label>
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
              <label htmlFor="case-scope" className="label">Authorised Scope</label>
              <textarea
                id="case-scope"
                className="textarea"
                rows={3}
                required
                value={scope}
                onChange={(e) => setScope(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="case-retention" className="label">Default Retention (Days)</label>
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
            <button type="submit" className="btn btn-primary" disabled={!token || creating}>
              {creating ? "Creating..." : "Create Case"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
