"use client";

import { useMemo, useState } from "react";
import { ChecksumCopy } from "@/components/ChecksumCopy";
import type { OpenApiEndpoint, OpenApiSummary } from "@/lib/documentation/types";

const METHOD_COLORS: Record<string, string> = {
  GET: "#087f65",
  POST: "#1d4ed8",
  PUT: "#b45309",
  PATCH: "#7c3aed",
  DELETE: "#b91c1c",
};

function buildExampleSnippet(ep: OpenApiEndpoint, lang: "curl" | "python" | "javascript" | "powershell"): string {
  const prefix = ep.path.startsWith("/api/") || ep.path.startsWith("/health") ? "" : "/api/v1";
  const url = `http://127.0.0.1:8000${prefix}${ep.path}`;
  const authHeader = ep.requires_auth ? ' -H "Authorization: Bearer $FORENSICNEXUS_TOKEN"' : "";
  if (lang === "curl") {
    return `curl -X ${ep.method}${authHeader} -H "Accept: application/json" "${url}"`;
  }
  if (lang === "javascript") {
    const jsHdr = ep.requires_auth
      ? '  headers: { Authorization: `Bearer ${process.env.FORENSICNEXUS_TOKEN}`, Accept: "application/json" },\n'
      : '  headers: { Accept: "application/json" },\n';
    return `const res = await fetch("${url}", {\n  method: "${ep.method}",\n${jsHdr}});\nconsole.log(res.status, await res.json());`;
  }
  if (lang === "powershell") {
    const hdr = ep.requires_auth
      ? '$headers = @{ Authorization = "Bearer $env:FORENSICNEXUS_TOKEN"; Accept = "application/json" }\n'
      : '$headers = @{ Accept = "application/json" }\n';
    return `${hdr}Invoke-RestMethod -Method ${ep.method} -Uri "${url}" -Headers $headers`;
  }
  const pyHdr = ep.requires_auth
    ? 'headers = {"Authorization": f"Bearer {os.environ[\'FORENSICNEXUS_TOKEN\']}"}\n'
    : "headers = {}\n";
  return `import os, requests\n${pyHdr}resp = requests.request("${ep.method}", "${url}", headers=headers, timeout=15)\nprint(resp.status_code, resp.json())`;
}

export function ApiExplorer({ summary }: { summary: OpenApiSummary }) {
  const [selectedTag, setSelectedTag] = useState<string>("ALL");
  const [selectedMethod, setSelectedMethod] = useState<string>("ALL");
  const [query, setQuery] = useState<string>("");
  const [lang, setLang] = useState<"curl" | "python" | "javascript" | "powershell">("curl");

  const availableTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const ep of summary.endpoints) {
      for (const t of ep.tags) tagSet.add(t);
    }
    return Array.from(tagSet).sort();
  }, [summary.endpoints]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return summary.endpoints.filter((ep) => {
      if (selectedTag !== "ALL" && !ep.tags.includes(selectedTag)) return false;
      if (selectedMethod !== "ALL" && ep.method !== selectedMethod) return false;
      if (!q) return true;
      return `${ep.method} ${ep.path} ${ep.summary} ${ep.description} ${ep.tags.join(" ")}`
        .toLowerCase()
        .includes(q);
    });
  }, [summary.endpoints, selectedTag, selectedMethod, query]);

  return (
    <div>
      {/* Filter bar */}
      <div
        className="editorial-box"
        style={{
          marginBottom: "1.5rem",
          display: "grid",
          gap: "1rem",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          alignItems: "end",
        }}
      >
        <div>
          <label htmlFor="api-search" style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.35rem" }}>
            Search Endpoints
          </label>
          <input
            id="api-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by path, summary, or tag..."
            style={{
              width: "100%",
              padding: "0.55rem 0.75rem",
              borderRadius: "8px",
              border: "1px solid var(--border-strong)",
              background: "var(--surface)",
              color: "var(--text-primary)",
              fontSize: "0.9rem",
            }}
          />
        </div>

        <div>
          <label htmlFor="api-tag" style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.35rem" }}>
            Resource Tag
          </label>
          <select
            id="api-tag"
            value={selectedTag}
            onChange={(e) => setSelectedTag(e.target.value)}
            style={{
              width: "100%",
              padding: "0.55rem 0.75rem",
              borderRadius: "8px",
              border: "1px solid var(--border-strong)",
              background: "var(--surface)",
              color: "var(--text-primary)",
              fontSize: "0.9rem",
            }}
          >
            <option value="ALL">All Tags ({availableTags.length})</option>
            {availableTags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="api-method" style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.35rem" }}>
            HTTP Method
          </label>
          <select
            id="api-method"
            value={selectedMethod}
            onChange={(e) => setSelectedMethod(e.target.value)}
            style={{
              width: "100%",
              padding: "0.55rem 0.75rem",
              borderRadius: "8px",
              border: "1px solid var(--border-strong)",
              background: "var(--surface)",
              color: "var(--text-primary)",
              fontSize: "0.9rem",
            }}
          >
            <option value="ALL">All Methods</option>
            {["GET", "POST", "PUT", "PATCH", "DELETE"].map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <span style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.35rem" }}>
            Example Language
          </span>
          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
            {(["curl", "python", "javascript", "powershell"] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className={lang === l ? "btn btn-primary" : "btn btn-secondary"}
                style={{ padding: "0.42rem 0.7rem", fontSize: "0.8rem" }}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p aria-live="polite" style={{ fontSize: "0.86rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
        Showing {filtered.length} of {summary.endpoint_count} verified OpenAPI endpoints from{" "}
        <code>{summary.source_file}</code>.
      </p>

      <div style={{ display: "grid", gap: "1rem" }}>
        {filtered.map((ep) => (
          <article key={`${ep.method}-${ep.path}`} className="editorial-box">
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center", marginBottom: "0.55rem" }}>
              <span
                style={{
                  background: METHOD_COLORS[ep.method] ?? "#14251f",
                  color: "#ffffff",
                  fontFamily: "var(--font-mono)",
                  fontWeight: 700,
                  fontSize: "0.75rem",
                  padding: "0.2rem 0.55rem",
                  borderRadius: "6px",
                }}
              >
                {ep.method}
              </span>
              <code style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--text-primary)" }}>{ep.path}</code>
              {ep.requires_auth ? (
                <span className="badge badge-warn">Auth Required</span>
              ) : (
                <span className="badge badge-info">Public / Unauthenticated</span>
              )}
              {ep.tags.map((t) => (
                <span key={t} className="badge badge-verified">
                  {t}
                </span>
              ))}
            </div>

            {ep.summary && (
              <h3 style={{ margin: "0 0 0.35rem 0", fontSize: "1.02rem" }}>{ep.summary}</h3>
            )}
            {ep.description && (
              <p style={{ margin: "0 0 0.75rem 0", fontSize: "0.9rem", color: "var(--text-secondary)" }}>
                {ep.description}
              </p>
            )}

            <div style={{ display: "flex", flexWrap: "wrap", gap: "1.5rem", fontSize: "0.84rem", color: "var(--text-muted)", marginBottom: "0.85rem" }}>
              <div>
                <strong>Responses:</strong> {ep.responses.join(", ") || "—"}
              </div>
              {ep.parameters.length > 0 && (
                <div>
                  <strong>Parameters:</strong>{" "}
                  {ep.parameters.map((p) => `${p.name} (${p.in}${p.required ? ", required" : ""})`).join(", ")}
                </div>
              )}
            </div>

            <ChecksumCopy
              label={`Example (${lang})`}
              value={buildExampleSnippet(ep, lang)}
            />
          </article>
        ))}
      </div>
    </div>
  );
}
