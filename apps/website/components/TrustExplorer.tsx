"use client";

import { useMemo, useState } from "react";
import snapshotData from "@/content/validation-snapshot.json";
import { SITE } from "@/lib/site";

interface Control {
  control_id: string;
  kind: string;
  capability: string | null;
  domain: string;
  display_status: string;
  validation_scope: string | null;
  tested_commit: string | null;
  evidence_source: string;
  ci_run_urls: string[];
  verified_on: string | null;
  independent_review: string | null;
  known_limitations: string | null;
}

const STATUS_LABEL: Record<string, { label: string; cls: string; symbol: string }> = {
  CI_PASSED: { label: "CI PASSED", cls: "badge-supported", symbol: "✓" },
  LAB_VALIDATED: { label: "LAB VALIDATED", cls: "badge-supported", symbol: "✓" },
  IMPLEMENTED_UNVERIFIED: { label: "IMPLEMENTED UNVERIFIED", cls: "badge-experimental", symbol: "◐" },
  PARTIAL: { label: "PARTIAL", cls: "badge-experimental", symbol: "◐" },
  BLOCKED: { label: "BLOCKED", cls: "badge-blocked", symbol: "✕" },
  PENDING_INDEPENDENT_REVIEW: { label: "PENDING INDEPENDENT REVIEW", cls: "badge-pending", symbol: "…" },
  PRODUCTION_VALIDATED: { label: "PRODUCTION VALIDATED", cls: "badge-supported", symbol: "★" },
  UNAVAILABLE: { label: "EVIDENCE UNAVAILABLE", cls: "badge-blocked", symbol: "?" },
};

const DOMAIN_LABEL: Record<string, string> = {
  all: "All domains",
  security: "Security",
  forensic: "Forensic validation",
  desktop: "Desktop",
  ai: "AI",
  infrastructure: "Infrastructure",
  accessibility: "Accessibility",
  "supply-chain": "Supply chain",
  documentation: "Documentation",
  governance: "Governance & review",
  web: "Web",
};

export function TrustExplorer() {
  const controls = snapshotData.controls as Control[];
  const [domain, setDomain] = useState("all");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return controls.filter((c) => {
      if (domain !== "all" && c.domain !== domain) return false;
      if (status !== "all" && c.display_status !== status) return false;
      if (!q) return true;
      return `${c.control_id} ${c.capability} ${c.validation_scope} ${c.known_limitations}`.toLowerCase().includes(q);
    });
  }, [controls, domain, status, query]);

  const open = controls.filter((c) => !["CI_PASSED", "LAB_VALIDATED", "PRODUCTION_VALIDATED"].includes(c.display_status));
  const counts = snapshotData.status_counts as Record<string, number>;
  const selectStyle = { padding: "0.5rem 0.7rem", borderRadius: "8px", border: "1px solid var(--border-strong)", background: "#fff", color: "var(--text-primary)", fontSize: "0.9rem" } as const;

  return (
    <div>
      <div className="callout callout-info" style={{ marginBottom: "1.25rem" }}>
        <strong>Release maturity: {snapshotData.release_version} · {snapshotData.release_classification}.</strong>{" "}
        &ldquo;CI PASSED&rdquo; means automated checks passed in the stated environment; it is not production validation.
        Snapshot generated from register commit <code>{snapshotData.source_commit.slice(0, 10)}</code>.
      </div>

      <ul style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", listStyle: "none", padding: 0, margin: "0 0 1.25rem 0" }} aria-label="Status summary">
        {Object.entries(counts).map(([k, v]) => (
          <li key={k}>
            <span className={`badge ${STATUS_LABEL[k]?.cls ?? "badge-info"}`}>
              <span aria-hidden="true">{STATUS_LABEL[k]?.symbol} </span>
              {STATUS_LABEL[k]?.label ?? k}: {v}
            </span>
          </li>
        ))}
      </ul>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
        <label>
          <span style={{ display: "block", fontSize: "0.8rem", fontWeight: 600 }}>Search controls</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. RLS, G-09, memory" style={{ ...selectStyle, minWidth: "14rem" }} />
        </label>
        <label>
          <span style={{ display: "block", fontSize: "0.8rem", fontWeight: 600 }}>Domain</span>
          <select value={domain} onChange={(e) => setDomain(e.target.value)} style={selectStyle}>
            {Object.entries(DOMAIN_LABEL).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
          </select>
        </label>
        <label>
          <span style={{ display: "block", fontSize: "0.8rem", fontWeight: 600 }}>Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)} style={selectStyle}>
            <option value="all">All statuses</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => (<option key={k} value={k}>{v.label}</option>))}
          </select>
        </label>
      </div>

      <p aria-live="polite" style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
        Showing {filtered.length} of {controls.length} controls · {open.length} open blockers or pending items overall.
      </p>

      <div className="table-wrap" style={{ marginBottom: "2rem" }}>
        <table className="editorial-table">
          <caption className="sr-only">ForensicNexus validation controls generated from the canonical validation registers</caption>
          <thead>
            <tr>
              <th scope="col">Control</th>
              <th scope="col">Status</th>
              <th scope="col">Scope &amp; limitations</th>
              <th scope="col">Tested commit</th>
              <th scope="col">Evidence</th>
              <th scope="col">Verified</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => {
              const s = STATUS_LABEL[c.display_status] ?? STATUS_LABEL.UNAVAILABLE;
              return (
                <tr key={c.control_id}>
                  <td><strong>{c.control_id}</strong><br /><span style={{ fontSize: "0.84rem" }}>{c.capability}</span><br /><span className="badge badge-info" style={{ fontSize: "0.7rem" }}>{DOMAIN_LABEL[c.domain] ?? c.domain}</span></td>
                  <td><span className={`badge ${s.cls}`}><span aria-hidden="true">{s.symbol} </span>{s.label}</span></td>
                  <td style={{ fontSize: "0.85rem" }}>{c.validation_scope}{c.known_limitations && c.known_limitations !== c.validation_scope ? <><br /><em>Limitations: {c.known_limitations}</em></> : null}</td>
                  <td className="mono" style={{ fontSize: "0.78rem" }}>{c.tested_commit ? c.tested_commit.slice(0, 10) : "unavailable"}</td>
                  <td style={{ fontSize: "0.8rem" }}>
                    <a href={`${SITE.repoUrl}/blob/main/${c.evidence_source.split(" ")[0]}`} target="_blank" rel="noopener noreferrer">register ↗</a>
                    {c.ci_run_urls.slice(0, 1).map((u) => (<span key={u}> · <a href={u} target="_blank" rel="noopener noreferrer">CI run ↗</a></span>))}
                  </td>
                  <td className="mono" style={{ fontSize: "0.78rem", whiteSpace: "nowrap" }}>{c.verified_on ?? "unavailable"}</td>
                </tr>
              );
            })}
            {filtered.length === 0 && (<tr><td colSpan={6}>No controls match the current filters.</td></tr>)}
          </tbody>
        </table>
      </div>
    </div>
  );
}
