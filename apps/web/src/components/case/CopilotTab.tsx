"use client";

import React, { useMemo, useState } from "react";
import { AIPolicyResponse, AIResponse, apiFetch, ArtefactItem } from "@/lib/api";
import { CopyHashChip, EmptyState, StatusBadge } from "@/components/ui/Primitives";

const SUGGESTED_QUESTIONS = [
  "Summarise the observed authentication and privilege-escalation events across the selected artefacts.",
  "Identify competing explanations for any administrative policy changes in the bounded artefacts.",
  "List every cited artefact ID that references external network or cloud IAM activity.",
];

export function CopilotTab({
  caseId,
  token,
  artefacts,
  aiPolicy,
  onError,
}: {
  caseId: string;
  token: string;
  artefacts: ArtefactItem[];
  aiPolicy: AIPolicyResponse | null;
  onError: (msg: string) => void;
}) {
  const [question, setQuestion] = useState("");
  const [redactPreview, setRedactPreview] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [querying, setQuerying] = useState(false);
  const [history, setHistory] = useState<Array<{ question: string; response: AIResponse; timestamp: string }>>([]);

  const effectiveSelected = useMemo(() => {
    if (selectedIds.length > 0) return selectedIds;
    return artefacts.slice(0, 20).map((a) => a.id);
  }, [selectedIds, artefacts]);

  function toggleArtefact(id: string) {
    setSelectedIds((prev) => {
      const base = prev.length > 0 ? prev : artefacts.slice(0, 20).map((a) => a.id);
      if (base.includes(id)) {
        return base.filter((x) => x !== id);
      }
      return [...base, id].slice(0, 50);
    });
  }

  async function handleQuery(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    if (effectiveSelected.length === 0) {
      onError("No verified case artefacts available for grounded AI query.");
      return;
    }
    setQuerying(true);
    try {
      const res = await apiFetch<AIResponse>(`/api/v1/cases/${caseId}/ai/query`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: question.trim(),
          provider_preference: "local",
          bounded_source_ids: effectiveSelected.slice(0, 50),
          redact_preview: redactPreview,
        }),
      });
      setHistory((prev) => [{ question: question.trim(), response: res, timestamp: new Date().toISOString() }, ...prev]);
      setQuestion("");
    } catch (err) {
      onError(err instanceof Error ? err.message : "AI query failed");
    } finally {
      setQuerying(false);
    }
  }

  return (
    <section className="card" style={{ borderColor: "var(--ai)", marginBottom: 0 }}>
      <div className="card-header">
        <div>
          <h2 className="card-title" style={{ color: "var(--ai)" }}>
            NEXUS Copilot — Local-First Investigation Assistant
          </h2>
          <p className="card-subtitle">
            Zero write, execution, or finding-approval permissions &middot; Evidence text treated strictly as untrusted data
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
          <StatusBadge tone="ai">LOCAL-FIRST ({aiPolicy?.global_ai_mode ?? "local"})</StatusBadge>
          <StatusBadge tone="unverified">
            {aiPolicy?.global_cloud_ai_enabled && aiPolicy?.case_cloud_ai_approved
              ? "CLOUD EGRESS APPROVED"
              : "CLOUD AI DISABLED"}
          </StatusBadge>
        </div>
      </div>

      <div className="alert alert-warn" style={{ marginBottom: "0.85rem" }}>
        <strong>Governance Boundary:</strong> Every Copilot response is marked <code>draft_unverified</code> and requires human investigator verification against primary artefacts. Unsupported confidence percentages are never displayed.
      </div>

      {/* Suggested Forensic Questions */}
      <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginBottom: "0.8rem" }}>
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            className="btn btn-sm"
            onClick={() => setQuestion(q)}
            style={{ fontSize: "0.73rem" }}
          >
            {q.slice(0, 58)}...
          </button>
        ))}
      </div>

      {/* Bounded Evidence Source Selector */}
      {artefacts.length > 0 && (
        <div
          style={{
            background: "var(--bg)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
            padding: "0.65rem 0.8rem",
            marginBottom: "0.85rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.45rem", flexWrap: "wrap" }}>
            <span className="kv-label">Bounded Case Artefacts ({effectiveSelected.length} selected / max 50)</span>
            <label style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.75rem", cursor: "pointer" }}>
              <input type="checkbox" checked={redactPreview} onChange={(e) => setRedactPreview(e.target.checked)} />
              <span>Redact PII / Secrets in Preview</span>
            </label>
          </div>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", maxHeight: "96px", overflowY: "auto" }}>
            {artefacts.slice(0, 20).map((a) => {
              const checked = effectiveSelected.includes(a.id);
              return (
                <label
                  key={a.id}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.3rem",
                    padding: "0.18rem 0.45rem",
                    borderRadius: "var(--radius-sm)",
                    border: `1px solid ${checked ? "var(--ai)" : "var(--border)"}`,
                    background: checked ? "var(--status-experimental-bg)" : "var(--surface)",
                    fontSize: "0.7rem",
                    cursor: "pointer",
                  }}
                >
                  <input type="checkbox" checked={checked} onChange={() => toggleArtefact(a.id)} />
                  <span className="mono">{a.id.slice(0, 8)}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      <form onSubmit={handleQuery} style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem", flexWrap: "wrap" }}>
        <input
          className="input"
          style={{ flex: 1, minWidth: "240px" }}
          aria-label="Ask Nexus Copilot a case-scoped question"
          placeholder="Ask a bounded question across selected verified case artefacts..."
          required
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button type="submit" className="btn btn-ai" disabled={querying || artefacts.length === 0}>
          {querying ? "Synthesising..." : "Query Local AI"}
        </button>
      </form>

      {history.length === 0 ? (
        <EmptyState
          title="No Copilot queries in this session"
          description={
            artefacts.length === 0
              ? "Run a forensic method first to produce case artefacts that Copilot can cite."
              : "Submit a question above. Responses are strictly bounded to your selected case artefacts."
          }
        />
      ) : (
        <div style={{ display: "grid", gap: "0.85rem" }}>
          {history.map((entry, idx) => {
            const res = entry.response;
            return (
              <article
                key={`${entry.timestamp}-${idx}`}
                style={{
                  background: "var(--bg)",
                  border: "1px solid var(--border)",
                  borderLeft: "3px solid var(--ai)",
                  borderRadius: "var(--radius-md)",
                  padding: "0.85rem 1rem",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.5rem" }}>
                  <strong style={{ fontSize: "0.86rem" }}>Q: {entry.question}</strong>
                  <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                    <StatusBadge tone="unverified">{res.status}</StatusBadge>
                    <StatusBadge tone="ai" showIcon={false}>
                      {res.provider}
                    </StatusBadge>
                    {res.abstained && <StatusBadge tone="blocked">ABSTAINED</StatusBadge>}
                  </div>
                </div>

                <p style={{ margin: "0 0 0.7rem", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                  {res.summary}
                </p>

                {res.injection_warnings.map((w, i) => (
                  <div key={i} role="alert" className="alert alert-error" style={{ marginBottom: "0.5rem" }}>
                    <strong>Prompt Injection Guard Triggered:</strong> {w}
                  </div>
                ))}

                {res.claims.length > 0 && (
                  <div className="table-wrap" style={{ marginBottom: "0.65rem" }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Draft Claim</th>
                          <th>Type</th>
                          <th>Cited Artefact</th>
                          <th>Uncertainty / Competing Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {res.claims.map((c, cIdx) => (
                          <tr key={cIdx}>
                            <td>{c.statement}</td>
                            <td>
                              <StatusBadge tone={c.assertion_type === "observation" ? "info" : "experimental"} showIcon={false}>
                                {c.assertion_type}
                              </StatusBadge>
                            </td>
                            <td><CopyHashChip value={c.artefact_id} /></td>
                            <td style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>{c.uncertainty}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {res.redacted_excerpts_preview.length > 0 && (
                  <details style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
                    <summary style={{ cursor: "pointer", fontWeight: 600 }}>
                      Redacted Excerpts Sent to Model ({res.redacted_excerpts_preview.length})
                    </summary>
                    <div style={{ display: "grid", gap: "0.35rem", marginTop: "0.45rem" }}>
                      {res.redacted_excerpts_preview.map((ex, eIdx) => (
                        <div key={eIdx} className="mono" style={{ background: "var(--code-bg)", padding: "0.45rem 0.6rem", borderRadius: "var(--radius-sm)" }}>
                          [{ex.artefact_id.slice(0, 8)}] {ex.excerpt}
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
