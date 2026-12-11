"use client";

import React, { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AIPolicyResponse,
  ApiClientError,
  apiFetch,
  ArtefactItem,
  AuditLogItem,
  CaseItem,
  CustodyChainResponse,
  EventItem,
  EvidenceItem,
  EvidencePreviewResponse,
  FindingItem,
  GraphResponse,
  makeIdempotencyKey,
  MembershipItem,
  ReportItem,
  RunItem,
} from "@/lib/api";
import { useWorkspace } from "@/lib/workspace-context";
import { EntityGraphCanvas } from "@/components/EntityGraphCanvas";
import { TrustLensPanel } from "@/components/case/TrustLensPanel";
import { EvidenceVaultTab } from "@/components/case/EvidenceVaultTab";
import { CustodyLedgerTab } from "@/components/case/CustodyLedgerTab";
import { ForensicStudiosTab } from "@/components/case/ForensicStudiosTab";
import { TimelineTab } from "@/components/case/TimelineTab";
import { FindingsReportsTab } from "@/components/case/FindingsReportsTab";
import { CopilotTab } from "@/components/case/CopilotTab";
import { CaseAdminTab } from "@/components/case/CaseAdminTab";
import {
  IconClock,
  IconCpu,
  IconDatabase,
  IconFileCheck,
  IconLink,
  IconMaximize,
  IconNetwork,
  IconSparkles,
  IconUsers,
} from "@/components/ui/Icons";
import {
  CopyHashChip,
  EmptyState,
  ErrorAlert,
  mapStatusToTone,
  SkeletonBlock,
  StatusBadge,
} from "@/components/ui/Primitives";

type TabId = "evidence" | "custody" | "runs" | "timeline" | "findings" | "graph" | "ai" | "admin";

export default function CaseWorkspacePage({ params }: { params: Promise<{ caseId: string }> }) {
  const { caseId } = use(params);
  const { token, sessionGeneration, signOut, methods, pushNotification } = useWorkspace();

  const workspaceAbortRef = useRef<AbortController | null>(null);
  const workspaceReqIdRef = useRef<number>(0);
  const inspectAbortRef = useRef<AbortController | null>(null);
  const inspectReqIdRef = useRef<number>(0);
  const sessionGenRef = useRef<number>(sessionGeneration);
  sessionGenRef.current = sessionGeneration;

  const [activeTab, setActiveTab] = useState<TabId>("evidence");
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [loading, setLoading] = useState(false);

  const [caseData, setCaseData] = useState<CaseItem | null>(null);
  const [evidenceList, setEvidenceList] = useState<EvidenceItem[]>([]);
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceItem | null>(null);
  const [custody, setCustody] = useState<CustodyChainResponse | null>(null);
  const [preview, setPreview] = useState<EvidencePreviewResponse | null>(null);
  const [previewOffset, setPreviewOffset] = useState(0);
  const [previewLength, setPreviewLength] = useState(512);
  const [manifestJson, setManifestJson] = useState<string | null>(null);

  const [runs, setRuns] = useState<RunItem[]>([]);
  const [artefacts, setArtefacts] = useState<ArtefactItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [findings, setFindings] = useState<FindingItem[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [graph, setGraph] = useState<GraphResponse | null>(null);
  const [aiPolicy, setAiPolicy] = useState<AIPolicyResponse | null>(null);
  const [memberships, setMemberships] = useState<MembershipItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [auditBlocked, setAuditBlocked] = useState(false);

  const [caseNotes, setCaseNotes] = useState("");
  const [bookmarkedEvents, setBookmarkedEvents] = useState<string[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Strict cross-case & cross-session state reset and request cancellation
  useEffect(() => {
    workspaceAbortRef.current?.abort();
    workspaceAbortRef.current = null;
    workspaceReqIdRef.current += 1;
    inspectAbortRef.current?.abort();
    inspectAbortRef.current = null;
    inspectReqIdRef.current += 1;
    setCaseData(null);
    setEvidenceList([]);
    setSelectedEvidence(null);
    setCustody(null);
    setPreview(null);
    setPreviewOffset(0);
    setManifestJson(null);
    setRuns([]);
    setArtefacts([]);
    setEvents([]);
    setFindings([]);
    setReports([]);
    setGraph(null);
    setAiPolicy(null);
    setMemberships([]);
    setAuditLogs([]);
    setAuditBlocked(false);
    setError(null);
    setStatusMsg(null);

    if (typeof window !== "undefined") {
      setCaseNotes(window.sessionStorage.getItem(`fn_notes_${caseId}`) ?? "");
      try {
        const rawBm = window.sessionStorage.getItem(`fn_bookmarks_${caseId}`);
        setBookmarkedEvents(rawBm ? (JSON.parse(rawBm) as string[]) : []);
      } catch {
        setBookmarkedEvents([]);
      }
    }
    return () => {
      workspaceAbortRef.current?.abort();
      workspaceAbortRef.current = null;
      inspectAbortRef.current?.abort();
      inspectAbortRef.current = null;
    };
  }, [caseId, sessionGeneration]);

  const inspectEvidence = useCallback(
    async (ev: EvidenceItem, offset = 0, length = 512) => {
      if (!token) return;
      inspectAbortRef.current?.abort();
      const controller = new AbortController();
      inspectAbortRef.current = controller;
      const reqId = ++inspectReqIdRef.current;
      const expectedGen = sessionGenRef.current;

      setSelectedEvidence(ev);
      setPreviewOffset(offset);
      setPreviewLength(length);
      setPreview(null);
      setManifestJson(null);
      try {
        const chain = await apiFetch<CustodyChainResponse>(
          `/api/v1/cases/${caseId}/evidence/${ev.id}/custody`,
          token,
          { signal: controller.signal },
        );
        if (sessionGenRef.current !== expectedGen || inspectReqIdRef.current !== reqId || controller.signal.aborted) {
          return;
        }
        setCustody(chain);
        if (ev.status === "verified") {
          try {
            const p = await apiFetch<EvidencePreviewResponse>(
              `/api/v1/cases/${caseId}/evidence/${ev.id}/preview?offset=${offset}&length=${length}`,
              token,
              { signal: controller.signal },
            );
            if (sessionGenRef.current !== expectedGen || inspectReqIdRef.current !== reqId || controller.signal.aborted) {
              return;
            }
            setPreview(p);
          } catch (previewErr) {
            if (previewErr instanceof DOMException && previewErr.name === "AbortError") return;
            // Auditors are denied /preview by design — leave preview null gracefully
            setPreview(null);
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (sessionGenRef.current !== expectedGen || inspectReqIdRef.current !== reqId) return;
        if (err instanceof ApiClientError && err.status === 401) {
          signOut("Your OIDC bearer token expired or was rejected (HTTP 401). Please sign in again.");
          return;
        }
        setError(err instanceof Error ? err.message : "Failed to inspect evidence");
      }
    },
    [caseId, token, signOut],
  );

  const refreshAdmin = useCallback(async () => {
    if (!token) return;
    try {
      const m = await apiFetch<MembershipItem[]>(`/api/v1/cases/${caseId}/memberships`, token);
      setMemberships(m);
    } catch {
      // ignore if restricted
    }
    try {
      const a = await apiFetch<AuditLogItem[]>(`/api/v1/cases/${caseId}/audit`, token);
      setAuditLogs(a);
      setAuditBlocked(false);
    } catch {
      setAuditLogs([]);
      setAuditBlocked(true);
    }
  }, [caseId, token]);

  const refreshAll = useCallback(async () => {
    if (!token) return;
    workspaceAbortRef.current?.abort();
    const controller = new AbortController();
    workspaceAbortRef.current = controller;
    const reqId = ++workspaceReqIdRef.current;
    const expectedGen = sessionGenRef.current;

    setLoading(true);
    setError(null);
    try {
      const reqOpts: RequestInit = { signal: controller.signal };
      const [c, evs, r, arts, tl, fnds, reps, gr, pol] = await Promise.all([
        apiFetch<CaseItem>(`/api/v1/cases/${caseId}`, token, reqOpts),
        apiFetch<EvidenceItem[]>(`/api/v1/cases/${caseId}/evidence`, token, reqOpts),
        apiFetch<RunItem[]>(`/api/v1/cases/${caseId}/runs`, token, reqOpts),
        apiFetch<ArtefactItem[]>(`/api/v1/cases/${caseId}/artefacts`, token, reqOpts),
        apiFetch<EventItem[]>(`/api/v1/cases/${caseId}/events`, token, reqOpts),
        apiFetch<FindingItem[]>(`/api/v1/cases/${caseId}/findings`, token, reqOpts),
        apiFetch<ReportItem[]>(`/api/v1/cases/${caseId}/reports`, token, reqOpts),
        apiFetch<GraphResponse>(`/api/v1/cases/${caseId}/graph`, token, reqOpts),
        apiFetch<AIPolicyResponse>(`/api/v1/cases/${caseId}/ai/policy`, token, reqOpts).catch(() => null),
      ]);
      if (
        sessionGenRef.current !== expectedGen ||
        workspaceReqIdRef.current !== reqId ||
        controller.signal.aborted
      ) {
        return;
      }
      setCaseData(c);
      setEvidenceList(evs);
      setRuns(r);
      setArtefacts(arts);
      setEvents(tl);
      setFindings(fnds);
      setReports(reps);
      setGraph(gr);
      setAiPolicy(pol);
      await refreshAdmin();

      if (evs.length > 0 && sessionGenRef.current === expectedGen && workspaceReqIdRef.current === reqId) {
        const target = evs.find((e) => e.id === selectedEvidence?.id) ?? evs[0];
        await inspectEvidence(target, 0, previewLength);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (sessionGenRef.current !== expectedGen || workspaceReqIdRef.current !== reqId) return;
      if (err instanceof ApiClientError && err.status === 401) {
        signOut("Your OIDC bearer token expired or was rejected (HTTP 401). Please sign in again.");
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to load investigation workspace");
    } finally {
      if (sessionGenRef.current === expectedGen && workspaceReqIdRef.current === reqId) {
        setLoading(false);
      }
    }
  }, [caseId, token, inspectEvidence, previewLength, refreshAdmin, selectedEvidence?.id, signOut]);

  useEffect(() => {
    if (token) {
      void refreshAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caseId, token]);

  async function handleChangePreviewWindow(offset: number, length: number) {
    if (!selectedEvidence) return;
    await inspectEvidence(selectedEvidence, offset, length);
  }

  async function handleExportManifest() {
    if (!selectedEvidence || !token) return;
    try {
      const m = await apiFetch<Record<string, unknown>>(
        `/api/v1/cases/${caseId}/evidence/${selectedEvidence.id}/export-manifest`,
        token,
        { method: "POST", headers: { "Idempotency-Key": makeIdempotencyKey() } },
      );
      setManifestJson(JSON.stringify(m, null, 2));
      setActiveTab("custody");
      setStatusMsg("Signed offline custody manifest exported.");
      pushNotification({ level: "success", title: "Custody manifest exported", detail: selectedEvidence.id.slice(0, 8) });
      await inspectEvidence(selectedEvidence, previewOffset, previewLength);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to export signed manifest");
    }
  }

  function handleToggleBookmark(eventId: string) {
    setBookmarkedEvents((prev) => {
      const next = prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId];
      window.sessionStorage.setItem(`fn_bookmarks_${caseId}`, JSON.stringify(next));
      return next;
    });
  }

  function handleSaveNotes(val: string) {
    setCaseNotes(val);
    window.sessionStorage.setItem(`fn_notes_${caseId}`, val);
  }

  if (!token) {
    return (
      <section className="card">
        <EmptyState
          title="Authentication Required"
          description="Sign in with your OIDC Bearer JWT in the Command Centre to access authorised investigations."
          action={
            <Link href="/" className="btn btn-primary btn-sm">
              Return to Sign In
            </Link>
          }
        />
      </section>
    );
  }

  const panelGridClass = !leftOpen && !rightOpen
    ? "three-panel both-collapsed"
    : !leftOpen
      ? "three-panel left-collapsed"
      : !rightOpen
        ? "three-panel right-collapsed"
        : "three-panel";

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode; count?: number }> = [
    { id: "evidence", label: "Evidence & Hex", icon: <IconDatabase size={14} />, count: evidenceList.length },
    { id: "custody", label: "Custody Ledger", icon: <IconLink size={14} />, count: custody?.events.length },
    { id: "runs", label: "Jobs & Runs", icon: <IconCpu size={14} />, count: runs.length },
    { id: "timeline", label: "Timeline", icon: <IconClock size={14} />, count: events.length },
    { id: "findings", label: "Findings & Reports", icon: <IconFileCheck size={14} />, count: findings.length },
    { id: "graph", label: "Entity Graph", icon: <IconNetwork size={14} />, count: graph?.edges.length },
    { id: "ai", label: "Nexus Copilot", icon: <IconSparkles size={14} /> },
    { id: "admin", label: "Case Admin", icon: <IconUsers size={14} />, count: memberships.length },
  ];

  return (
    <div>
      {error && <ErrorAlert message={error} onRetry={() => void refreshAll()} onDismiss={() => setError(null)} />}
      {statusMsg && (
        <div role="status" className="alert alert-ok" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
          <span><strong>Status:</strong> {statusMsg}</span>
          <button type="button" className="btn btn-sm" onClick={() => setStatusMsg(null)}>Dismiss</button>
        </div>
      )}

      {loading && !caseData ? (
        <div style={{ display: "grid", gap: "0.75rem", marginBottom: "1rem" }}>
          <SkeletonBlock height={110} />
          <SkeletonBlock height={340} />
        </div>
      ) : caseData ? (
        <section className="card" aria-labelledby="overview-heading">
          <div className="card-header" style={{ marginBottom: "0.8rem" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
                <h1 id="overview-heading" style={{ margin: 0, fontSize: "1.28rem", fontWeight: 700 }}>
                  {caseData.title}
                </h1>
                <StatusBadge tone={mapStatusToTone(caseData.status)}>{caseData.status}</StatusBadge>
              </div>
              <p className="card-subtitle" style={{ marginTop: "0.3rem" }}>
                <strong>Authority:</strong> {caseData.authority} &middot; <strong>Scope:</strong> {caseData.scope}
              </p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
              <CopyHashChip value={caseData.id} />
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setLeftOpen((v) => !v)}
                aria-pressed={leftOpen}
              >
                {leftOpen ? "Hide Tree" : "Show Tree"}
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setRightOpen((v) => !v)}
                aria-pressed={rightOpen}
              >
                {rightOpen ? "Hide Trust Lens" : "Show Trust Lens"}
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  const full = leftOpen || rightOpen;
                  setLeftOpen(!full);
                  setRightOpen(!full);
                }}
                title="Toggle full-screen central examination"
              >
                <IconMaximize size={13} />
                <span>{leftOpen || rightOpen ? "Focus" : "3-Panel"}</span>
              </button>
            </div>
          </div>

          <div className="kpi-grid" style={{ marginBottom: "0.85rem" }}>
            <div className="kpi-card">
              <div className="kpi-label">Evidence Vault</div>
              <div className="kpi-value">{evidenceList.length}</div>
            </div>
            <div className="kpi-card kpi-analysis">
              <div className="kpi-label">Forensic Runs</div>
              <div className="kpi-value">{runs.length}</div>
            </div>
            <div className="kpi-card kpi-info">
              <div className="kpi-label">Timeline Events</div>
              <div className="kpi-value">{events.length}</div>
            </div>
            <div className="kpi-card kpi-ai">
              <div className="kpi-label">Cited Findings</div>
              <div className="kpi-value">{findings.length}</div>
            </div>
            <div className="kpi-card kpi-ok">
              <div className="kpi-label">Signed Reports</div>
              <div className="kpi-value">{reports.length}</div>
            </div>
          </div>

          <nav aria-label="Case workspace tabs" className="tab-bar">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`tab-btn ${activeTab === t.id ? "tab-btn-active" : ""}`}
                onClick={() => setActiveTab(t.id)}
              >
                {t.icon}
                <span>{t.label}</span>
                {t.count !== undefined && (
                  <span style={{ fontSize: "0.68rem", opacity: 0.8 }}>({t.count})</span>
                )}
              </button>
            ))}
          </nav>
        </section>
      ) : null}

      <div className={panelGridClass}>
        {/* LEFT PANEL: EVIDENCE TREE, BOOKMARKS, NOTES & LIVE ENGINE REGISTER */}
        {leftOpen && (
          <aside className="panel-card" aria-label="Evidence tree and investigation notes">
            <div className="card-header" style={{ marginBottom: "0.6rem", paddingBottom: "0.45rem" }}>
              <h2 className="card-title" style={{ fontSize: "0.85rem" }}>Evidence Tree</h2>
              <span className="badge badge-info">{evidenceList.length}</span>
            </div>

            {evidenceList.length === 0 ? (
              <p style={{ color: "var(--text-muted)", fontSize: "0.78rem", marginTop: 0 }}>
                No evidence acquired yet.
              </p>
            ) : (
              <div style={{ marginBottom: "0.95rem" }}>
                {evidenceList.map((ev) => {
                  const isSel = selectedEvidence?.id === ev.id;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      className={`tree-item ${isSel ? "tree-item-active" : ""}`}
                      onClick={() => void inspectEvidence(ev, 0, previewLength)}
                    >
                      <div style={{ fontWeight: 600, fontSize: "0.79rem", wordBreak: "break-word" }}>
                        {String(ev.source.filename ?? ev.id.slice(0, 12))}
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.2rem" }}>
                        <span className="mono" style={{ fontSize: "0.67rem", color: "var(--text-muted)" }}>
                          {String(ev.source.source_type ?? "evidence")}
                        </span>
                        <StatusBadge tone={mapStatusToTone(ev.status)} showIcon={false}>
                          {ev.status}
                        </StatusBadge>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="card-header" style={{ marginBottom: "0.5rem", paddingBottom: "0.4rem" }}>
              <h2 className="card-title" style={{ fontSize: "0.82rem" }}>Live Method Register</h2>
            </div>
            <div style={{ display: "grid", gap: "0.3rem", fontSize: "0.73rem", marginBottom: "0.95rem" }}>
              {methods.length === 0 ? (
                <span style={{ color: "var(--text-muted)" }}>Register unavailable</span>
              ) : (
                methods.slice(0, 5).map((m) => (
                  <div key={m.method_id} className="posture-row">
                    <span className="mono" style={{ fontSize: "0.7rem", color: "var(--text-secondary)" }}>
                      {m.method_id}
                    </span>
                    <StatusBadge tone={mapStatusToTone(m.validation_status)} showIcon={false}>
                      {m.validation_status}
                    </StatusBadge>
                  </div>
                ))
              )}
            </div>

            <div className="card-header" style={{ marginBottom: "0.45rem", paddingBottom: "0.4rem" }}>
              <h2 className="card-title" style={{ fontSize: "0.82rem" }}>Session Notes</h2>
              <span className="badge badge-readonly">Local</span>
            </div>
            <textarea
              aria-label="Case session notes"
              className="textarea"
              rows={4}
              placeholder="Scratchpad notes (sessionStorage, scoped to this case)..."
              value={caseNotes}
              onChange={(e) => handleSaveNotes(e.target.value)}
              style={{ fontSize: "0.76rem" }}
            />
          </aside>
        )}

        {/* CENTRAL EXAMINATION WORKBENCH */}
        <div style={{ minWidth: 0 }}>
          {activeTab === "evidence" && (
            <EvidenceVaultTab
              caseId={caseId}
              token={token}
              evidenceList={evidenceList}
              selectedEvidence={selectedEvidence}
              preview={preview}
              previewOffset={previewOffset}
              previewLength={previewLength}
              onSelectEvidence={(ev) => inspectEvidence(ev, 0, previewLength)}
              onChangePreviewWindow={handleChangePreviewWindow}
              onRefreshAll={refreshAll}
              onStatus={(msg) => {
                setStatusMsg(msg);
                pushNotification({ level: "success", title: "Evidence Vault", detail: msg });
              }}
              onError={setError}
            />
          )}

          {activeTab === "custody" && (
            <CustodyLedgerTab
              caseId={caseId}
              token={token}
              selectedEvidence={selectedEvidence}
              custody={custody}
              manifestJson={manifestJson}
              onExportManifest={handleExportManifest}
              onRefreshEvidence={refreshAll}
              onStatus={(msg) => {
                setStatusMsg(msg);
                pushNotification({ level: "success", title: "Custody Ledger", detail: msg });
              }}
              onError={setError}
            />
          )}

          {activeTab === "runs" && (
            <ForensicStudiosTab
              caseId={caseId}
              token={token}
              evidenceList={evidenceList}
              methods={methods}
              runs={runs}
              artefacts={artefacts}
              onRefreshAll={refreshAll}
              onStatus={(msg) => {
                setStatusMsg(msg);
                pushNotification({ level: "info", title: "Forensic Run", detail: msg });
              }}
              onError={setError}
            />
          )}

          {activeTab === "timeline" && (
            <TimelineTab
              events={events}
              artefacts={artefacts}
              bookmarkedEventIds={bookmarkedEvents}
              onToggleBookmark={handleToggleBookmark}
            />
          )}

          {activeTab === "findings" && (
            <FindingsReportsTab
              caseId={caseId}
              token={token}
              artefacts={artefacts}
              findings={findings}
              reports={reports}
              onRefreshAll={refreshAll}
              onStatus={(msg) => {
                setStatusMsg(msg);
                pushNotification({ level: "success", title: "Findings & Reports", detail: msg });
              }}
              onError={setError}
            />
          )}

          {activeTab === "graph" && (
            <section className="card" style={{ marginBottom: 0 }}>
              <div className="card-header">
                <div>
                  <h2 className="card-title">NEXUS Entity Graph &amp; Provenance Table</h2>
                  <p className="card-subtitle">
                    Every relationship edge is backed by an immutable extracted artefact UUID — never fabricated
                  </p>
                </div>
                {graph && (
                  <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                    <StatusBadge tone="info" showIcon={false}>Nodes: {graph.nodes.length}</StatusBadge>
                    <StatusBadge tone="verified" showIcon={false}>Edges: {graph.edges.length}</StatusBadge>
                  </div>
                )}
              </div>
              {!graph || graph.edges.length === 0 ? (
                <EmptyState
                  title="No entity relationships extracted yet"
                  description="Run an allowlisted forensic parser on verified evidence to populate entity relationships."
                />
              ) : (
                <>
                  <EntityGraphCanvas nodes={graph.nodes} edges={graph.edges} />
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Source</th>
                          <th>Relation</th>
                          <th>Target</th>
                          <th>Assertion</th>
                          <th>Supporting Artefact</th>
                        </tr>
                      </thead>
                      <tbody>
                        {graph.edges.map((e) => (
                          <tr key={e.id}>
                            <td className="mono">{e.source_label}</td>
                            <td><strong>{e.relation}</strong></td>
                            <td className="mono">{e.target_label}</td>
                            <td>
                              <StatusBadge tone={e.assertion_type === "observed" ? "verified" : "experimental"} showIcon={false}>
                                {e.assertion_type} ({e.confidence})
                              </StatusBadge>
                            </td>
                            <td><CopyHashChip value={e.artefact_id} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          )}

          {activeTab === "ai" && (
            <CopilotTab
              caseId={caseId}
              token={token}
              artefacts={artefacts}
              aiPolicy={aiPolicy}
              onError={setError}
            />
          )}

          {activeTab === "admin" && (
            <CaseAdminTab
              caseId={caseId}
              token={token}
              memberships={memberships}
              auditLogs={auditLogs}
              auditBlocked={auditBlocked}
              onRefreshAdmin={refreshAdmin}
              onStatus={(msg) => {
                setStatusMsg(msg);
                pushNotification({ level: "success", title: "Case Administration", detail: msg });
              }}
              onError={setError}
            />
          )}
        </div>

        {/* RIGHT PANEL: TRUST LENS & EVIDENCE DNA */}
        {rightOpen && (
          <TrustLensPanel
            selectedEvidence={selectedEvidence}
            custody={custody}
            onExportManifest={handleExportManifest}
            onOpenCustody={() => setActiveTab("custody")}
            onOpenCopilot={() => setActiveTab("ai")}
          />
        )}
      </div>
    </div>
  );
}
