"use client";

import React, { useMemo, useState } from "react";
import { apiFetch, ArtefactItem, EvidenceItem, MethodRegisterItem, RunItem } from "@/lib/api";
import { CopyHashChip, EmptyState, mapStatusToTone, StatusBadge } from "@/components/ui/Primitives";

const FALLBACK_METHODS = [
  { method_id: "windows.evtx", label: "windows.evtx (EVTX XML/JSONL)" },
  { method_id: "windows.artefacts", label: "windows.artefacts (Windows Host Artefacts)" },
  { method_id: "browser.sqlite", label: "browser.sqlite (Browser History SQLite)" },
  { method_id: "file.metadata", label: "file.metadata (Magic, Entropy, Safe ZIP)" },
  { method_id: "cloud.audit", label: "cloud.audit (AWS/Azure/GCP JSON)" },
  { method_id: "network.pcap_email", label: "network.pcap_email (PCAP / EML)" },
  { method_id: "malware.static", label: "malware.static (Static PE/ELF/IOC)" },
  { method_id: "mobile_ot.import", label: "mobile_ot.import (Mobile/OT Import)" },
  { method_id: "disk.tsk_fls", label: "disk.tsk_fls (Sleuth Kit CLI)" },
  { method_id: "memory.volatility3", label: "memory.volatility3 (Volatility 3 CLI)" },
];

export function ForensicStudiosTab({
  caseId,
  token,
  evidenceList,
  methods,
  runs,
  artefacts,
  onRefreshAll,
  onStatus,
  onError,
}: {
  caseId: string;
  token: string;
  evidenceList: EvidenceItem[];
  methods: MethodRegisterItem[];
  runs: RunItem[];
  artefacts: ArtefactItem[];
  onRefreshAll: () => Promise<void>;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const verifiedEvidence = useMemo(() => evidenceList.filter((e) => e.status === "verified"), [evidenceList]);
  const [runEvidenceId, setRunEvidenceId] = useState<string>(verifiedEvidence[0]?.id ?? evidenceList[0]?.id ?? "");
  const [runMethodId, setRunMethodId] = useState<string>("windows.evtx");
  const [queueing, setQueueing] = useState(false);
  const [selectedArtefactId, setSelectedArtefactId] = useState<string | null>(null);
  const [artefactQuery, setArtefactQuery] = useState("");

  const activeMethod = useMemo(
    () => methods.find((m) => m.method_id === runMethodId) ?? null,
    [methods, runMethodId],
  );

  const selectedArtefact = useMemo(
    () => artefacts.find((a) => a.id === selectedArtefactId) ?? null,
    [artefacts, selectedArtefactId],
  );

  const filteredArtefacts = useMemo(() => {
    const q = artefactQuery.trim().toLowerCase();
    if (!q) return artefacts;
    return artefacts.filter(
      (a) =>
        a.id.toLowerCase().includes(q) ||
        JSON.stringify(a.locator).toLowerCase().includes(q) ||
        JSON.stringify(a.payload).toLowerCase().includes(q),
    );
  }, [artefacts, artefactQuery]);

  async function handleQueueRun(e: React.FormEvent) {
    e.preventDefault();
    const targetEv = runEvidenceId || verifiedEvidence[0]?.id || "";
    if (!targetEv) return;
    setQueueing(true);
    try {
      await apiFetch(`/api/v1/cases/${caseId}/runs`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          evidence_id: targetEv,
          method_id: runMethodId,
          method_version: activeMethod?.method_version ?? "1.0.0",
          parameters: {},
        }),
      });
      onStatus(`Queued isolated worker run for allowlisted method ${runMethodId}.`);
      await onRefreshAll();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to queue forensic run");
    } finally {
      setQueueing(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: "0.95rem" }}>
      <div className="grid-2">
        <section className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Specialist Examination Runner</h2>
              <p className="card-subtitle">Allowlisted adapters only &middot; Read-only evidence mount &middot; No-network sandbox</p>
            </div>
            {activeMethod && (
              <StatusBadge tone={mapStatusToTone(activeMethod.validation_status)}>
                {activeMethod.validation_status}
              </StatusBadge>
            )}
          </div>

          <form onSubmit={handleQueueRun} style={{ display: "grid", gap: "0.7rem" }}>
            <div>
              <label htmlFor="studio-evidence" className="label">Target Verified Evidence</label>
              <select
                id="studio-evidence"
                className="select"
                value={runEvidenceId || verifiedEvidence[0]?.id || ""}
                onChange={(e) => setRunEvidenceId(e.target.value)}
                required
              >
                {evidenceList.length === 0 && <option value="">No evidence available</option>}
                {evidenceList.map((e) => (
                  <option key={e.id} value={e.id} disabled={e.status !== "verified"}>
                    {String(e.source.filename ?? e.id)} ({e.status})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="studio-method" className="label">Allowlisted Forensic Method</label>
              <select
                id="studio-method"
                className="select"
                value={runMethodId}
                onChange={(e) => setRunMethodId(e.target.value)}
              >
                {methods.length > 0
                  ? methods.map((m) => (
                      <option key={m.method_id} value={m.method_id}>
                        {m.method_id} — {m.tool_name} ({m.validation_status})
                      </option>
                    ))
                  : FALLBACK_METHODS.map((m) => (
                      <option key={m.method_id} value={m.method_id}>
                        {m.label}
                      </option>
                    ))}
              </select>
            </div>

            {activeMethod && (
              <div className="alert" style={{ marginBottom: 0, fontSize: "0.77rem" }}>
                <div>
                  <strong>Engine:</strong> {activeMethod.tool_name} <span className="mono">({activeMethod.tool_version})</span>
                </div>
                <div style={{ color: "var(--text-muted)", marginTop: "0.2rem" }}>
                  <strong>Limitations:</strong> {activeMethod.limitations}
                </div>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={queueing || verifiedEvidence.length === 0}
            >
              {queueing ? "Queueing Run..." : "Queue Isolated Worker Run"}
            </button>
          </form>
        </section>

        <section className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Processing Jobs Console ({runs.length})</h2>
              <p className="card-subtitle">Append-only examination history — failures and warnings are never hidden</p>
            </div>
          </div>
          {runs.length === 0 ? (
            <EmptyState
              title="No forensic runs executed yet"
              description="Select verified evidence and an allowlisted forensic method to queue a sandboxed examination run."
            />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Method</th>
                    <th>Status</th>
                    <th>Artefacts</th>
                    <th>Diagnostics</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <div className="mono" style={{ fontWeight: 600 }}>{r.method_id}</div>
                        <div className="mono" style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>
                          v{r.method_version} &middot; {r.created_by}
                        </div>
                      </td>
                      <td>
                        <StatusBadge tone={mapStatusToTone(r.status)}>{r.status}</StatusBadge>
                      </td>
                      <td className="mono">{String(r.manifest.artefact_count ?? 0)}</td>
                      <td style={{ fontSize: "0.76rem", color: "var(--text-secondary)", maxWidth: "220px" }}>
                        {String(
                          r.manifest.error ??
                            (Array.isArray(r.manifest.warnings) && r.manifest.warnings.length > 0
                              ? r.manifest.warnings.join("; ")
                              : "Completed cleanly"),
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Extracted Artefacts Inspector */}
      <section className="card" style={{ marginBottom: 0 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Extracted Artefacts ({filteredArtefacts.length})</h2>
            <p className="card-subtitle">All extracted artefact payloads are rendered as inert text — never executed</p>
          </div>
          <input
            type="search"
            aria-label="Filter extracted artefacts"
            className="input"
            style={{ width: "220px", padding: "0.32rem 0.6rem", fontSize: "0.78rem" }}
            placeholder="Search artefact ID or payload..."
            value={artefactQuery}
            onChange={(e) => setArtefactQuery(e.target.value)}
          />
        </div>

        {filteredArtefacts.length === 0 ? (
          <EmptyState
            title="No extracted artefacts match"
            description="Run a forensic method against verified evidence to extract structured artefacts."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Artefact ID</th>
                  <th>Source Locator</th>
                  <th>Preview</th>
                  <th>Inspect</th>
                </tr>
              </thead>
              <tbody>
                {filteredArtefacts.slice(0, 50).map((a) => (
                  <tr key={a.id} style={selectedArtefactId === a.id ? { background: "var(--surface-selected)" } : undefined}>
                    <td><CopyHashChip value={a.id} /></td>
                    <td className="mono" style={{ fontSize: "0.72rem", maxWidth: "220px" }}>
                      {JSON.stringify(a.locator)}
                    </td>
                    <td className="mono" style={{ fontSize: "0.72rem", color: "var(--text-secondary)", maxWidth: "340px" }}>
                      {JSON.stringify(a.payload).slice(0, 120)}
                      {JSON.stringify(a.payload).length > 120 ? "..." : ""}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setSelectedArtefactId(selectedArtefactId === a.id ? null : a.id)}
                      >
                        {selectedArtefactId === a.id ? "Close" : "Payload"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {selectedArtefact && (
          <div style={{ marginTop: "0.85rem" }}>
            <div className="kv-label" style={{ marginBottom: "0.35rem" }}>
              Raw Extracted Payload — Artefact {selectedArtefact.id}
            </div>
            <pre className="mono" style={{ background: "var(--code-bg)", border: "1px solid var(--border)", borderRadius: "var(--radius-md)", padding: "0.75rem", maxHeight: "260px", overflow: "auto", margin: 0 }}>
              {JSON.stringify({ locator: selectedArtefact.locator, payload: selectedArtefact.payload }, null, 2)}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}
