"use client";

import React, { useMemo, useState } from "react";
import {
  API_BASE,
  apiFetch,
  computeFileSha256,
  EvidenceItem,
  EvidencePreviewResponse,
  formatBytes,
} from "@/lib/api";
import {
  CopyHashChip,
  EmptyState,
  mapStatusToTone,
  StatusBadge,
} from "@/components/ui/Primitives";

export function EvidenceVaultTab({
  caseId,
  token,
  evidenceList,
  selectedEvidence,
  preview,
  previewOffset,
  previewLength,
  onSelectEvidence,
  onChangePreviewWindow,
  onRefreshAll,
  onStatus,
  onError,
}: {
  caseId: string;
  token: string;
  evidenceList: EvidenceItem[];
  selectedEvidence: EvidenceItem | null;
  preview: EvidencePreviewResponse | null;
  previewOffset: number;
  previewLength: number;
  onSelectEvidence: (ev: EvidenceItem) => Promise<void>;
  onChangePreviewWindow: (offset: number, length: number) => Promise<void>;
  onRefreshAll: () => Promise<void>;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [sourceType, setSourceType] = useState("evtx");
  const [sourceIdentifier, setSourceIdentifier] = useState("");
  const [acqTool, setAcqTool] = useState("lab-export");
  const [acqToolVersion, setAcqToolVersion] = useState("1.0");
  const [acqAuthority, setAcqAuthority] = useState("");
  const [initialHold, setInitialHold] = useState(false);
  const [ingesting, setIngesting] = useState(false);
  const [ingestStage, setIngestStage] = useState<string | null>(null);

  const [vaultQuery, setVaultQuery] = useState("");
  const [vaultStatus, setVaultStatus] = useState("all");
  const [jumpOffset, setJumpOffset] = useState(String(previewOffset));

  const filteredVault = useMemo(() => {
    const q = vaultQuery.trim().toLowerCase();
    return evidenceList.filter((ev) => {
      if (vaultStatus !== "all" && ev.status !== vaultStatus) return false;
      if (!q) return true;
      const fname = String(ev.source.filename ?? "").toLowerCase();
      return fname.includes(q) || ev.id.toLowerCase().includes(q) || (ev.sha256 ?? "").toLowerCase().includes(q);
    });
  }, [evidenceList, vaultQuery, vaultStatus]);

  async function handleIngest(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setIngesting(true);
    setIngestStage("1/4 Computing client-side SHA-256...");
    try {
      const expectedSha = await computeFileSha256(file);
      setIngestStage("2/4 Reserving evidence ID & upload session...");
      const reserved = await apiFetch<EvidenceItem>(`/api/v1/cases/${caseId}/evidence`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          expected_sha256: expectedSha,
          expected_size_bytes: file.size,
          legal_hold: initialHold,
          source: {
            source_type: sourceType,
            source_identifier: sourceIdentifier.trim(),
            acquisition_tool: acqTool.trim(),
            acquisition_tool_version: acqToolVersion.trim(),
            acquisition_authority: acqAuthority.trim(),
          },
        }),
      });
      setIngestStage("3/4 Streaming bytes into quarantine storage...");
      const uploadResp = await fetch(`${API_BASE}${reserved.upload_url}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: file,
      });
      if (!uploadResp.ok) {
        throw new Error(`Upload failed with HTTP ${uploadResp.status}`);
      }
      setIngestStage("4/4 Finalising SHA-256 verification & vault lock...");
      const finalized = await apiFetch<EvidenceItem>(
        `/api/v1/cases/${caseId}/evidence/${reserved.id}/finalize`,
        token,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ upload_session_id: reserved.upload_session_id }),
        },
      );
      onStatus(`Verified and locked ${file.name} (SHA-256: ${finalized.sha256})`);
      setFile(null);
      setIngestStage(null);
      await onRefreshAll();
      await onSelectEvidence(finalized);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Evidence acquisition failed");
      setIngestStage(null);
    } finally {
      setIngesting(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: "0.95rem" }}>
      <div className="grid-2">
        <section className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Evidence Acquisition Wizard</h2>
              <p className="card-subtitle">Client-side SHA-256 &rarr; Quarantine stream &rarr; Server-side verification</p>
            </div>
            <StatusBadge tone="readonly">Read-Only Originals</StatusBadge>
          </div>

          <form onSubmit={handleIngest} style={{ display: "grid", gap: "0.65rem" }}>
            <label className="dropzone">
              <input type="file" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              <div style={{ color: "var(--evidence)", fontWeight: 650, fontSize: "0.85rem" }}>
                {file ? file.name : "Select or Drop Forensic Evidence File"}
              </div>
              <div style={{ color: "var(--text-muted)", fontSize: "0.74rem" }}>
                {file
                  ? `${formatBytes(file.size)} (${file.size.toLocaleString()} bytes) — SHA-256 verified before & after transfer`
                  : "RAW/DD, EVTX, PCAP, SQLite, Cloud Audit JSON/JSONL, EML, or static binary"}
              </div>
            </label>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
              <div>
                <label htmlFor="ev-source-type" className="label">Source Category</label>
                <select id="ev-source-type" className="select" value={sourceType} onChange={(e) => setSourceType(e.target.value)}>
                  <option value="evtx">Windows EVTX / XML / JSONL</option>
                  <option value="log_export">Cloud / OT / Mobile Log Export</option>
                  <option value="pcap">Network PCAP / Email</option>
                  <option value="binary">Binary / Static Sample</option>
                  <option value="disk_image">Disk Image (RAW / E01)</option>
                  <option value="memory_dump">Memory Dump</option>
                  <option value="archive">Archive</option>
                </select>
              </div>
              <div>
                <label htmlFor="ev-source-id" className="label">Source Identifier (Host / Asset)</label>
                <input
                  id="ev-source-id"
                  className="input"
                  placeholder="e.g. WKSTN-FIN-04"
                  required
                  value={sourceIdentifier}
                  onChange={(e) => setSourceIdentifier(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
              <div>
                <label htmlFor="ev-acq-tool" className="label">Acquisition Tool</label>
                <input id="ev-acq-tool" className="input" required value={acqTool} onChange={(e) => setAcqTool(e.target.value)} />
              </div>
              <div>
                <label htmlFor="ev-acq-ver" className="label">Tool Version</label>
                <input id="ev-acq-ver" className="input" required value={acqToolVersion} onChange={(e) => setAcqToolVersion(e.target.value)} />
              </div>
            </div>

            <div>
              <label htmlFor="ev-acq-auth" className="label">Acquisition Authority</label>
              <input
                id="ev-acq-auth"
                className="input"
                placeholder="e.g. Warrant / Charter Ref"
                required
                value={acqAuthority}
                onChange={(e) => setAcqAuthority(e.target.value)}
              />
            </div>

            <label style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", fontSize: "0.78rem", color: "var(--text-secondary)", cursor: "pointer" }}>
              <input type="checkbox" checked={initialHold} onChange={(e) => setInitialHold(e.target.checked)} />
              <span>Place immediate Legal Hold at acquisition</span>
            </label>

            {ingestStage && (
              <div className="alert alert-ok" role="status" style={{ marginBottom: 0 }}>
                {ingestStage}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={!token || !file || ingesting}>
              {ingesting ? "Verifying & Locking..." : "Acquire & Verify Evidence"}
            </button>
          </form>
        </section>

        <section className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Case Evidence Vault ({filteredVault.length})</h2>
              <p className="card-subtitle">Immutable originals — LocalDevVault is non-WORM development storage</p>
            </div>
            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
              <select
                aria-label="Filter evidence status"
                className="select"
                style={{ width: "auto", padding: "0.28rem 0.5rem", fontSize: "0.75rem" }}
                value={vaultStatus}
                onChange={(e) => setVaultStatus(e.target.value)}
              >
                <option value="all">All</option>
                <option value="verified">Verified</option>
                <option value="pending">Pending</option>
                <option value="quarantined">Quarantined</option>
                <option value="disposed">Disposed</option>
              </select>
              <input
                type="search"
                aria-label="Search evidence vault"
                className="input"
                style={{ width: "145px", padding: "0.28rem 0.5rem", fontSize: "0.75rem" }}
                placeholder="Filter file/hash..."
                value={vaultQuery}
                onChange={(e) => setVaultQuery(e.target.value)}
              />
            </div>
          </div>

          {filteredVault.length === 0 ? (
            <EmptyState
              title="No evidence items found"
              description="Acquire forensic evidence using the Acquisition Wizard to populate the case vault."
            />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>File &amp; SHA-256</th>
                    <th>Status</th>
                    <th>Hold</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVault.map((ev) => {
                    const isSelected = selectedEvidence?.id === ev.id;
                    return (
                      <tr key={ev.id} style={isSelected ? { background: "var(--surface-selected)" } : undefined}>
                        <td>
                          <div style={{ fontWeight: 600, wordBreak: "break-word" }}>
                            {String(ev.source.filename ?? ev.id)}
                          </div>
                          <div style={{ marginTop: "0.2rem" }}>
                            {ev.sha256 ? <CopyHashChip value={ev.sha256} /> : <span className="mono">pending</span>}
                          </div>
                        </td>
                        <td>
                          <StatusBadge tone={mapStatusToTone(ev.status)}>{ev.status}</StatusBadge>
                        </td>
                        <td>
                          {ev.legal_hold ? <StatusBadge tone="unverified">HOLD</StatusBadge> : <span style={{ color: "var(--text-muted)" }}>No</span>}
                        </td>
                        <td>
                          <button type="button" className="btn btn-sm" onClick={() => void onSelectEvidence(ev)}>
                            {isSelected ? "Active" : "Inspect"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Paginated Read-Only Hexadecimal & Safe-ASCII Explorer */}
      {selectedEvidence && (
        <section className="card" aria-labelledby="hex-viewer-heading" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 id="hex-viewer-heading" className="card-title">
                Read-Only Hexadecimal &amp; Safe-ASCII Explorer
              </h2>
              <p className="card-subtitle">
                Bounded read-only preview of {String(selectedEvidence.source.filename ?? selectedEvidence.id)} — untrusted bytes rendered safely as plain text
              </p>
            </div>
            <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
              <select
                aria-label="Hex preview window size"
                className="select"
                style={{ width: "auto", padding: "0.26rem 0.5rem", fontSize: "0.75rem" }}
                value={previewLength}
                onChange={(e) => void onChangePreviewWindow(previewOffset, Number(e.target.value))}
              >
                <option value={256}>256 B</option>
                <option value={512}>512 B</option>
                <option value={1024}>1024 B</option>
                <option value={2048}>2048 B</option>
              </select>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = Math.max(0, Number.parseInt(jumpOffset, 10) || 0);
                  void onChangePreviewWindow(parsed, previewLength);
                }}
                style={{ display: "inline-flex", gap: "0.3rem", alignItems: "center" }}
              >
                <input
                  aria-label="Byte offset"
                  className="input mono"
                  style={{ width: "92px", padding: "0.26rem 0.45rem", fontSize: "0.74rem" }}
                  value={jumpOffset}
                  onChange={(e) => setJumpOffset(e.target.value)}
                  placeholder="Offset"
                />
                <button type="submit" className="btn btn-sm">
                  Seek
                </button>
              </form>
              <button
                type="button"
                className="btn btn-sm"
                disabled={previewOffset <= 0}
                onClick={() => {
                  const next = Math.max(0, previewOffset - previewLength);
                  setJumpOffset(String(next));
                  void onChangePreviewWindow(next, previewLength);
                }}
              >
                Prev
              </button>
              <button
                type="button"
                className="btn btn-sm"
                disabled={!preview || previewOffset + previewLength >= preview.total_size_bytes}
                onClick={() => {
                  const next = previewOffset + previewLength;
                  setJumpOffset(String(next));
                  void onChangePreviewWindow(next, previewLength);
                }}
              >
                Next
              </button>
            </div>
          </div>

          {selectedEvidence.status !== "verified" ? (
            <EmptyState
              title="Preview locked until evidence is verified"
              description={`Evidence is currently in "${selectedEvidence.status}" state. Finalise SHA-256 verification before byte inspection.`}
            />
          ) : !preview ? (
            <EmptyState
              title="No preview loaded"
              description="Your role may restrict raw byte previews (auditors are blocked from /preview by default), or the preview is loading."
            />
          ) : (
            <div className="hex-console" role="region" aria-label="Read-only hexadecimal and ASCII evidence preview" style={{ marginBottom: 0 }}>
              <div style={{ color: "var(--evidence)", fontWeight: 600, marginBottom: "0.4rem", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
                <span>
                  OFFSET 0x{preview.offset.toString(16).padStart(8, "0").toUpperCase()} &middot; WINDOW {preview.length} B / {preview.total_size_bytes.toLocaleString()} B TOTAL
                </span>
                <span>READ-ONLY STREAM</span>
              </div>
              <pre className="mono" style={{ margin: 0, whiteSpace: "pre-wrap" }}>
                {preview.hex_dump}
              </pre>
              <pre
                className="mono"
                style={{
                  margin: "0.6rem 0 0",
                  paddingTop: "0.55rem",
                  borderTop: "1px solid var(--border-subtle)",
                  color: "var(--text-muted)",
                  whiteSpace: "pre-wrap",
                }}
              >
                SAFE ASCII: {preview.safe_ascii}
              </pre>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
