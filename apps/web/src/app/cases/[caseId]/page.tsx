"use client";

import React, { use, useEffect, useState } from "react";
import {
  API_BASE,
  apiFetch,
  CaseItem,
  CustodyChainResponse,
  EvidenceItem,
  makeIdempotencyKey,
} from "@/lib/api";

type TabId = "evidence" | "runs" | "timeline" | "findings" | "graph" | "ai";

interface RunItem {
  id: string;
  evidence_id: string;
  method_id: string;
  method_version: string;
  status: string;
  manifest: Record<string, unknown>;
  created_by: string;
  created_at: string;
}

interface EventItem {
  id: string;
  artefact_id: string;
  event_type: string;
  original_time: string | null;
  utc_time: string | null;
  uncertainty: Record<string, unknown>;
}

interface ArtefactItem {
  id: string;
  run_id: string;
  locator: Record<string, unknown>;
  payload: Record<string, unknown>;
}

interface FindingItem {
  id: string;
  revision: number;
  author: string;
  reviewer: string | null;
  status: string;
  body: Record<string, unknown>;
}

interface ReportItem {
  id: string;
  title: string;
  manifest_hash: string;
  key_id: string;
  created_by: string;
  created_at: string;
}

interface GraphResponse {
  nodes: Array<{ id: string; entity_type: string; label: string }>;
  edges: Array<{
    id: string;
    source_label: string;
    relation: string;
    target_label: string;
    artefact_id: string;
    assertion_type: string;
    confidence: number;
  }>;
}

interface AIResponse {
  status: string;
  provider: string;
  abstained: boolean;
  summary: string;
  claims: Array<{ statement: string; assertion_type: string; artefact_id: string; uncertainty: string }>;
  injection_warnings: string[];
  redacted_excerpts_preview: Array<{ artefact_id: string; excerpt: string }>;
}

async function sha256File(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default function CaseWorkspacePage({ params }: { params: Promise<{ caseId: string }> }) {
  const { caseId } = use(params);
  const [token, setToken] = useState("");
  const [activeTab, setActiveTab] = useState<TabId>("evidence");

  const [caseData, setCaseData] = useState<CaseItem | null>(null);
  const [evidenceList, setEvidenceList] = useState<EvidenceItem[]>([]);
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceItem | null>(null);
  const [custody, setCustody] = useState<CustodyChainResponse | null>(null);
  const [preview, setPreview] = useState<{ hex_dump: string; safe_ascii: string; total_size_bytes: number } | null>(null);
  const [manifestJson, setManifestJson] = useState<string | null>(null);

  const [runs, setRuns] = useState<RunItem[]>([]);
  const [artefacts, setArtefacts] = useState<ArtefactItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [findings, setFindings] = useState<FindingItem[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [graph, setGraph] = useState<GraphResponse | null>(null);
  const [showOriginalTime, setShowOriginalTime] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Ingest state
  const [file, setFile] = useState<File | null>(null);
  const [sourceType, setSourceType] = useState("evtx");
  const [sourceIdentifier, setSourceIdentifier] = useState("");
  const [acqTool, setAcqTool] = useState("lab-export");
  const [acqToolVersion, setAcqToolVersion] = useState("1.0");
  const [acqAuthority, setAcqAuthority] = useState("");
  const [ingesting, setIngesting] = useState(false);

  // Run queue state
  const [runEvidenceId, setRunEvidenceId] = useState("");
  const [runMethodId, setRunMethodId] = useState("windows.evtx");

  // Finding & Report state
  const [findingClaim, setFindingClaim] = useState("");
  const [findingClass, setFindingClass] = useState("observed_fact");
  const [findingRationale, setFindingRationale] = useState("");
  const [findingArtefactId, setFindingArtefactId] = useState("");
  const [reportTitle, setReportTitle] = useState("");

  // AI state
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiResult, setAiResult] = useState<AIResponse | null>(null);

  // Hold / Transfer state
  const [holdReason, setHoldReason] = useState("");
  const [transferTo, setTransferTo] = useState("");
  const [transferReason, setTransferReason] = useState("");

  async function refreshAll(activeToken: string) {
    setError(null);
    try {
      const [c, evs, r, arts, tl, fnds, reps, gr] = await Promise.all([
        apiFetch<CaseItem>(`/api/v1/cases/${caseId}`, activeToken),
        apiFetch<EvidenceItem[]>(`/api/v1/cases/${caseId}/evidence`, activeToken),
        apiFetch<RunItem[]>(`/api/v1/cases/${caseId}/runs`, activeToken),
        apiFetch<ArtefactItem[]>(`/api/v1/cases/${caseId}/artefacts`, activeToken),
        apiFetch<EventItem[]>(`/api/v1/cases/${caseId}/events`, activeToken),
        apiFetch<FindingItem[]>(`/api/v1/cases/${caseId}/findings`, activeToken),
        apiFetch<ReportItem[]>(`/api/v1/cases/${caseId}/reports`, activeToken),
        apiFetch<GraphResponse>(`/api/v1/cases/${caseId}/graph`, activeToken),
      ]);
      setCaseData(c);
      setEvidenceList(evs);
      setRuns(r);
      setArtefacts(arts);
      setEvents(tl);
      setFindings(fnds);
      setReports(reps);
      setGraph(gr);
      if (evs.length > 0 && !runEvidenceId) setRunEvidenceId(evs[0].id);
      if (arts.length > 0 && !findingArtefactId) setFindingArtefactId(arts[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load case workspace");
    }
  }

  useEffect(() => {
    const saved = window.sessionStorage.getItem("fn_bearer_token") ?? "";
    setToken(saved);
    if (saved) void refreshAll(saved);
  }, [caseId]);

  async function inspectEvidence(ev: EvidenceItem) {
    setSelectedEvidence(ev);
    setPreview(null);
    setManifestJson(null);
    setError(null);
    try {
      const chain = await apiFetch<CustodyChainResponse>(`/api/v1/cases/${caseId}/evidence/${ev.id}/custody`, token);
      setCustody(chain);
      if (ev.status === "verified") {
        const p = await apiFetch<{ hex_dump: string; safe_ascii: string; total_size_bytes: number }>(
          `/api/v1/cases/${caseId}/evidence/${ev.id}/preview?offset=0&length=256`,
          token,
        );
        setPreview(p);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to inspect evidence");
    }
  }

  async function handleIngest(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setIngesting(true);
    setError(null);
    setStatusMsg("Computing client-side SHA-256...");
    try {
      const expectedSha = await sha256File(file);
      const reserved = await apiFetch<EvidenceItem>(`/api/v1/cases/${caseId}/evidence`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          expected_sha256: expectedSha,
          expected_size_bytes: file.size,
          source: {
            source_type: sourceType,
            source_identifier: sourceIdentifier,
            acquisition_tool: acqTool,
            acquisition_tool_version: acqToolVersion,
            acquisition_authority: acqAuthority,
          },
        }),
      });
      const uploadResp = await fetch(`${API_BASE}${reserved.upload_url}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: file,
      });
      if (!uploadResp.ok) throw new Error(`Upload failed with HTTP ${uploadResp.status}`);
      const finalized = await apiFetch<EvidenceItem>(
        `/api/v1/cases/${caseId}/evidence/${reserved.id}/finalize`,
        token,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ upload_session_id: reserved.upload_session_id }),
        },
      );
      setStatusMsg(`Verified and locked: ${finalized.sha256}`);
      setFile(null);
      await refreshAll(token);
      await inspectEvidence(finalized);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ingest failed");
      setStatusMsg(null);
    } finally {
      setIngesting(false);
    }
  }

  async function handleQueueRun(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch(`/api/v1/cases/${caseId}/runs`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ evidence_id: runEvidenceId, method_id: runMethodId, method_version: "1.0.0", parameters: {} }),
      });
      setStatusMsg(`Queued allowlisted method ${runMethodId}`);
      await refreshAll(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to queue run");
    }
  }

  async function handleCreateFinding(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch(`/api/v1/cases/${caseId}/findings`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          claim: findingClaim,
          classification: findingClass,
          source_artefact_ids: [findingArtefactId],
          rationale: findingRationale,
          competing_explanations: [],
        }),
      });
      setFindingClaim("");
      setFindingRationale("");
      setStatusMsg("Draft finding created (requires independent reviewer approval)");
      await refreshAll(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create finding");
    }
  }

  async function handleGenerateReport(e: React.FormEvent) {
    e.preventDefault();
    const approvedIds = findings.filter((f) => f.status === "approved").map((f) => f.id);
    if (approvedIds.length === 0) {
      setError("At least one independently approved finding is required to generate a signed report.");
      return;
    }
    try {
      await apiFetch(`/api/v1/cases/${caseId}/reports`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: reportTitle, finding_ids: approvedIds, template_version: "1.0" }),
      });
      setReportTitle("");
      setStatusMsg("Signed forensic report generated.");
      await refreshAll(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate report");
    }
  }

  async function handleAIQuery(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const boundedIds = artefacts.slice(0, 20).map((a) => a.id);
    if (boundedIds.length === 0) {
      setError("No verified case artefacts available for grounded AI query.");
      return;
    }
    try {
      const res = await apiFetch<AIResponse>(`/api/v1/cases/${caseId}/ai/query`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: aiQuestion, provider_preference: "local", bounded_source_ids: boundedIds, redact_preview: true }),
      });
      setAiResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI query failed");
    }
  }

  async function handlePlaceHold(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEvidence) return;
    try {
      await apiFetch(`/api/v1/cases/${caseId}/evidence/${selectedEvidence.id}/hold`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: holdReason }),
      });
      setHoldReason("");
      await refreshAll(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to place hold");
    }
  }

  async function handleOfferTransfer(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEvidence) return;
    try {
      await apiFetch(`/api/v1/cases/${caseId}/evidence/${selectedEvidence.id}/transfers`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to_custodian: transferTo, reason: transferReason }),
      });
      setTransferTo("");
      setTransferReason("");
      await inspectEvidence(selectedEvidence);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to offer transfer");
    }
  }

  async function handleExportManifest() {
    if (!selectedEvidence) return;
    try {
      const m = await apiFetch<Record<string, unknown>>(
        `/api/v1/cases/${caseId}/evidence/${selectedEvidence.id}/export-manifest`,
        token,
        { method: "POST", headers: { "Idempotency-Key": makeIdempotencyKey() } },
      );
      setManifestJson(JSON.stringify(m, null, 2));
      await inspectEvidence(selectedEvidence);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to export manifest");
    }
  }

  return (
    <div>
      {error && (
        <div role="alert" className="alert alert-error">
          <strong>Error:</strong> {error}
        </div>
      )}
      {statusMsg && (
        <div role="status" className="alert">
          <strong>Status:</strong> {statusMsg}
        </div>
      )}

      {caseData && (
        <section className="card" aria-labelledby="overview-heading">
          <h1 id="overview-heading" style={{ marginTop: 0, fontSize: "1.2rem" }}>{caseData.title}</h1>
          <div style={{ display: "flex", gap: "1.25rem", flexWrap: "wrap", color: "var(--text-muted)", fontSize: "0.85rem" }}>
            <div><strong>Authority:</strong> {caseData.authority}</div>
            <div><strong>Scope:</strong> {caseData.scope}</div>
            <div><strong>Evidence:</strong> {evidenceList.length}</div>
            <div><strong>Runs:</strong> {runs.length}</div>
            <div><strong>Events:</strong> {events.length}</div>
            <div><strong>Findings:</strong> {findings.length}</div>
          </div>
          <nav aria-label="Case workspace tabs" style={{ display: "flex", gap: "0.5rem", marginTop: "0.85rem", flexWrap: "wrap" }}>
            {(
              [
                ["evidence", "Evidence & Custody"],
                ["runs", "Jobs & Runs"],
                ["timeline", "Timeline"],
                ["findings", "Findings & Reports"],
                ["graph", "Entity Graph"],
                ["ai", "Local AI Panel"],
              ] as Array<[TabId, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`btn ${activeTab === id ? "btn-primary" : ""}`}
                onClick={() => setActiveTab(id)}
              >
                {label}
              </button>
            ))}
          </nav>
        </section>
      )}

      {activeTab === "evidence" && (
        <>
          <div className="grid-2">
            <section className="card">
              <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Evidence Ingest Wizard</h2>
              <form onSubmit={handleIngest} style={{ display: "grid", gap: "0.6rem" }}>
                <input type="file" className="input" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                <select className="select" value={sourceType} onChange={(e) => setSourceType(e.target.value)}>
                  <option value="evtx">Windows EVTX / XML / JSONL</option>
                  <option value="log_export">Cloud / OT / Mobile Log Export</option>
                  <option value="pcap">Network PCAP / Email</option>
                  <option value="binary">Binary / Static Sample</option>
                  <option value="disk_image">Disk Image</option>
                  <option value="memory_dump">Memory Dump</option>
                  <option value="archive">Archive</option>
                </select>
                <input className="input" placeholder="Source Identifier (Host / Asset)" required value={sourceIdentifier} onChange={(e) => setSourceIdentifier(e.target.value)} />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                  <input className="input" placeholder="Acquisition Tool" required value={acqTool} onChange={(e) => setAcqTool(e.target.value)} />
                  <input className="input" placeholder="Tool Version" required value={acqToolVersion} onChange={(e) => setAcqToolVersion(e.target.value)} />
                </div>
                <input className="input" placeholder="Acquisition Authority" required value={acqAuthority} onChange={(e) => setAcqAuthority(e.target.value)} />
                <button type="submit" className="btn btn-primary" disabled={!token || !file || ingesting}>
                  {ingesting ? "Verifying & Locking..." : "Acquire & Verify Evidence"}
                </button>
              </form>
            </section>

            <section className="card">
              <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Case Evidence Vault</h2>
              {evidenceList.length === 0 ? (
                <p style={{ color: "var(--text-muted)" }}>No evidence acquired yet.</p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr><th>File</th><th>Status</th><th>Hold</th><th>Inspect</th></tr>
                    </thead>
                    <tbody>
                      {evidenceList.map((ev) => (
                        <tr key={ev.id}>
                          <td>
                            <div>{String(ev.source.filename ?? ev.id)}</div>
                            <div className="mono" style={{ color: "var(--text-muted)", fontSize: "0.72rem" }}>{ev.sha256 ?? "pending"}</div>
                          </td>
                          <td><span className={`badge ${ev.status === "verified" ? "badge-ok" : ev.status === "quarantined" ? "badge-fail" : "badge-warn"}`}>{ev.status}</span></td>
                          <td>{ev.legal_hold ? <span className="badge badge-warn">HOLD</span> : "No"}</td>
                          <td><button type="button" className="btn" onClick={() => void inspectEvidence(ev)}>Inspect</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          {selectedEvidence && custody && (
            <section className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                <h2 style={{ margin: 0, fontSize: "1.05rem" }}>Custody Ledger &amp; Read-Only Explorer</h2>
                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                  <span className={`badge ${custody.chain_valid ? "badge-ok" : "badge-fail"}`}>{custody.chain_valid ? "CHAIN & SIGS VALID" : "INTEGRITY FAILURE"}</span>
                  <span className="badge badge-warn">Uncheckpointed tail: {custody.uncheckpointed_tail_count}</span>
                  <button type="button" className="btn btn-primary" onClick={() => void handleExportManifest()}>Export Signed Manifest</button>
                </div>
              </div>
              {preview && (
                <div className="card" style={{ background: "var(--bg)", marginTop: "0.75rem" }}>
                  <pre className="mono" style={{ margin: 0, whiteSpace: "pre-wrap" }}>{preview.hex_dump}</pre>
                  <pre className="mono" style={{ margin: "0.4rem 0 0", color: "var(--text-muted)", whiteSpace: "pre-wrap" }}>ASCII: {preview.safe_ascii}</pre>
                </div>
              )}
              <div className="table-wrap" style={{ marginTop: "0.75rem" }}>
                <table>
                  <thead><tr><th>Seq</th><th>Action</th><th>Actor</th><th>Reason</th><th>Event Hash</th></tr></thead>
                  <tbody>
                    {custody.events.map((ev) => (
                      <tr key={ev.seq}>
                        <td>{ev.seq}</td>
                        <td><strong>{String(ev.payload.action ?? "")}</strong></td>
                        <td>{String(ev.payload.actor ?? "")}</td>
                        <td>{String(ev.payload.reason ?? "")}</td>
                        <td className="mono" style={{ fontSize: "0.72rem" }}>{ev.event_hash}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="grid-2" style={{ marginTop: "1rem" }}>
                <form onSubmit={handlePlaceHold} style={{ display: "grid", gap: "0.5rem" }}>
                  <input className="input" placeholder="Legal hold reason..." required value={holdReason} onChange={(e) => setHoldReason(e.target.value)} />
                  <button type="submit" className="btn btn-danger">Place Legal Hold</button>
                </form>
                <form onSubmit={handleOfferTransfer} style={{ display: "grid", gap: "0.5rem" }}>
                  <input className="input" placeholder="Recipient subject" required value={transferTo} onChange={(e) => setTransferTo(e.target.value)} />
                  <input className="input" placeholder="Transfer reason..." required value={transferReason} onChange={(e) => setTransferReason(e.target.value)} />
                  <button type="submit" className="btn">Offer Transfer</button>
                </form>
              </div>
              {manifestJson && <pre className="mono card" style={{ background: "var(--bg)", maxHeight: "220px", overflow: "auto", marginTop: "0.75rem" }}>{manifestJson}</pre>}
            </section>
          )}
        </>
      )}

      {activeTab === "runs" && (
        <div className="grid-2">
          <section className="card">
            <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Queue Allowlisted Forensic Method</h2>
            <form onSubmit={handleQueueRun} style={{ display: "grid", gap: "0.65rem" }}>
              <select className="select" value={runEvidenceId} onChange={(e) => setRunEvidenceId(e.target.value)} required>
                {evidenceList.map((e) => (
                  <option key={e.id} value={e.id}>{String(e.source.filename ?? e.id)} ({e.status})</option>
                ))}
              </select>
              <select className="select" value={runMethodId} onChange={(e) => setRunMethodId(e.target.value)}>
                <option value="windows.evtx">windows.evtx (EVTX XML/JSONL)</option>
                <option value="file.metadata">file.metadata (Magic, Entropy, Safe ZIP)</option>
                <option value="cloud.audit">cloud.audit (AWS/Azure/GCP JSON)</option>
                <option value="network.pcap_email">network.pcap_email (PCAP / EML)</option>
                <option value="malware.static">malware.static (Static PE/ELF/IOC)</option>
                <option value="mobile_ot.import">mobile_ot.import (Mobile/OT Import)</option>
                <option value="disk.tsk_fls">disk.tsk_fls (Sleuth Kit CLI)</option>
                <option value="memory.volatility3">memory.volatility3 (Volatility 3 CLI)</option>
              </select>
              <button type="submit" className="btn btn-primary" disabled={!runEvidenceId}>Queue Isolated Worker Run</button>
            </form>
          </section>
          <section className="card">
            <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Job Console</h2>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Method</th><th>Status</th><th>Artefacts</th><th>Warnings / Error</th></tr></thead>
                <tbody>
                  {runs.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.method_id}</strong>@{r.method_version}</td>
                      <td><span className={`badge ${r.status === "completed" ? "badge-ok" : r.status === "failed" ? "badge-fail" : "badge-warn"}`}>{r.status}</span></td>
                      <td>{String(r.manifest.artefact_count ?? 0)}</td>
                      <td style={{ fontSize: "0.8rem" }}>{String(r.manifest.error ?? (Array.isArray(r.manifest.warnings) ? r.manifest.warnings.join("; ") : ""))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {activeTab === "timeline" && (
        <section className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
            <h2 style={{ margin: 0, fontSize: "1.05rem" }}>Case Timeline ({events.length} events)</h2>
            <button type="button" className="btn" onClick={() => setShowOriginalTime((v) => !v)}>
              Showing: {showOriginalTime ? "Original Timestamp" : "Normalized UTC"} (Toggle)
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Timestamp</th><th>Event Type</th><th>Uncertainty</th><th>Artefact ID</th></tr></thead>
              <tbody>
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td className="mono">{showOriginalTime ? (ev.original_time ?? "null") : (ev.utc_time ?? "UTC unknown (no tz)")}</td>
                    <td><strong>{ev.event_type}</strong></td>
                    <td>{ev.uncertainty.missing_timezone ? <span className="badge badge-warn">Missing TZ (Not Assumed)</span> : <span className="badge badge-ok">Explicit TZ</span>}</td>
                    <td className="mono" style={{ fontSize: "0.72rem" }}>{ev.artefact_id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === "findings" && (
        <div className="grid-2">
          <section className="card">
            <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Draft Cited Finding</h2>
            <form onSubmit={handleCreateFinding} style={{ display: "grid", gap: "0.6rem" }}>
              <textarea className="textarea" rows={3} placeholder="Factual assertion..." required value={findingClaim} onChange={(e) => setFindingClaim(e.target.value)} />
              <select className="select" value={findingClass} onChange={(e) => setFindingClass(e.target.value)}>
                <option value="observed_fact">Observed Fact</option>
                <option value="inference">Inference</option>
                <option value="hypothesis">Hypothesis</option>
                <option value="unknown">Unknown</option>
              </select>
              <select className="select" value={findingArtefactId} onChange={(e) => setFindingArtefactId(e.target.value)} required>
                {artefacts.map((a) => <option key={a.id} value={a.id}>Artefact {a.id.slice(0, 8)} ({JSON.stringify(a.locator)})</option>)}
              </select>
              <textarea className="textarea" rows={2} placeholder="Rationale..." required value={findingRationale} onChange={(e) => setFindingRationale(e.target.value)} />
              <button type="submit" className="btn btn-primary" disabled={!findingArtefactId}>Save Draft Finding</button>
            </form>
            <hr style={{ borderColor: "var(--border)", margin: "1rem 0" }} />
            <h3 style={{ marginTop: 0, fontSize: "0.95rem" }}>Generate Signed Report (Approved Findings Only)</h3>
            <form onSubmit={handleGenerateReport} style={{ display: "flex", gap: "0.5rem" }}>
              <input className="input" placeholder="Report Title" required value={reportTitle} onChange={(e) => setReportTitle(e.target.value)} />
              <button type="submit" className="btn btn-primary">Generate</button>
            </form>
          </section>

          <section className="card">
            <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Findings &amp; Signed Reports</h2>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Claim</th><th>Class</th><th>Status</th><th>Author / Reviewer</th></tr></thead>
                <tbody>
                  {findings.map((f) => (
                    <tr key={f.id}>
                      <td>{String(f.body.claim ?? "")}</td>
                      <td><span className="badge">{String(f.body.classification ?? "")}</span></td>
                      <td><span className={`badge ${f.status === "approved" ? "badge-ok" : "badge-warn"}`}>{f.status}</span></td>
                      <td>{f.author} / {f.reviewer ?? "pending"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {reports.length > 0 && (
              <div style={{ marginTop: "1rem" }}>
                <h3 style={{ fontSize: "0.95rem" }}>Signed Reports ({reports.length})</h3>
                {reports.map((r) => (
                  <div key={r.id} className="card" style={{ background: "var(--bg)" }}>
                    <strong>{r.title}</strong> — <span className="mono">{r.manifest_hash}</span> (key: {r.key_id})
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === "graph" && (
        <section className="card">
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Entity Graph (Accessible Provenance Table)</h2>
          {!graph || graph.edges.length === 0 ? (
            <p style={{ color: "var(--text-muted)" }}>No entity relationships extracted yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Source</th><th>Relation</th><th>Target</th><th>Assertion</th><th>Supporting Artefact</th></tr></thead>
                <tbody>
                  {graph.edges.map((e) => (
                    <tr key={e.id}>
                      <td>{e.source_label}</td>
                      <td><strong>{e.relation}</strong></td>
                      <td>{e.target_label}</td>
                      <td><span className="badge badge-ok">{e.assertion_type} ({e.confidence})</span></td>
                      <td className="mono" style={{ fontSize: "0.72rem" }}>{e.artefact_id}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === "ai" && (
        <section className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
            <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Local-First AI Drafting Panel</h2>
            <span className="badge badge-warn">UNVERIFIED DRAFT ONLY — CLOUD AI DISABLED BY DEFAULT</span>
          </div>
          <form onSubmit={handleAIQuery} style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
            <input className="input" placeholder="Ask a bounded question across verified case artefacts..." required value={aiQuestion} onChange={(e) => setAiQuestion(e.target.value)} />
            <button type="submit" className="btn btn-primary">Query Local AI</button>
          </form>
          {aiResult && (
            <div>
              <div className="alert alert-warn">
                <strong>{aiResult.status}</strong> ({aiResult.provider}): {aiResult.summary}
              </div>
              {aiResult.injection_warnings.map((w, i) => (
                <div key={i} className="alert alert-error"><strong>Prompt Injection Guard:</strong> {w}</div>
              ))}
              {aiResult.claims.length > 0 && (
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Claim</th><th>Type</th><th>Cited Artefact</th><th>Uncertainty</th></tr></thead>
                    <tbody>
                      {aiResult.claims.map((c, idx) => (
                        <tr key={idx}>
                          <td>{c.statement}</td>
                          <td><span className="badge">{c.assertion_type}</span></td>
                          <td className="mono" style={{ fontSize: "0.72rem" }}>{c.artefact_id}</td>
                          <td>{c.uncertainty}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
