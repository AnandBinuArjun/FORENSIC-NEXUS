"use client";

import React from "react";
import { CustodyChainResponse, EvidenceItem, formatBytes } from "@/lib/api";
import { EvidenceDNA } from "@/components/EvidenceDNA";
import { CopyHashChip, KvRow, mapStatusToTone, StatusBadge } from "@/components/ui/Primitives";

export function TrustLensPanel({
  selectedEvidence,
  custody,
  onExportManifest,
  onOpenCustody,
  onOpenCopilot,
}: {
  selectedEvidence: EvidenceItem | null;
  custody: CustodyChainResponse | null;
  onExportManifest: () => Promise<void>;
  onOpenCustody: () => void;
  onOpenCopilot: () => void;
}) {
  return (
    <aside className="panel-card inspector-panel" aria-label="Trust Lens evidence provenance and integrity inspector">
      <div className="card-header" style={{ marginBottom: "0.65rem", paddingBottom: "0.5rem" }}>
        <div>
          <h2 className="card-title" style={{ fontSize: "0.86rem" }}>
            Trust Lens
          </h2>
          <p className="card-subtitle" style={{ fontSize: "0.71rem" }}>
            Persistent provenance &amp; integrity
          </p>
        </div>
        {custody ? (
          <StatusBadge tone={custody.chain_valid ? "verified" : "failed"}>
            {custody.chain_valid ? "VERIFIED" : "ALERT"}
          </StatusBadge>
        ) : selectedEvidence ? (
          <StatusBadge tone={mapStatusToTone(selectedEvidence.status)}>{selectedEvidence.status}</StatusBadge>
        ) : null}
      </div>

      {!selectedEvidence ? (
        <p style={{ color: "var(--text-muted)", fontSize: "0.79rem", margin: 0 }}>
          Select an evidence item from the Evidence Tree or Vault to inspect Evidence DNA, SHA-256 integrity, storage protection, and custody provenance.
        </p>
      ) : (
        <div>
          <EvidenceDNA
            sha256={selectedEvidence.sha256 ?? null}
            filename={String(selectedEvidence.source.filename ?? selectedEvidence.id)}
            evidenceId={selectedEvidence.id}
            sizeBytes={selectedEvidence.size_bytes}
            sourceType={String(selectedEvidence.source.source_type ?? "evidence")}
            custodyCount={custody?.events.length}
          />

          <KvRow label="Evidence Identifier" value={<CopyHashChip value={selectedEvidence.id} />} />
          <KvRow
            label="Original Filename"
            value={<strong style={{ wordBreak: "break-word" }}>{String(selectedEvidence.source.filename ?? selectedEvidence.id)}</strong>}
          />
          <KvRow
            label="Source &amp; Host"
            value={`${String(selectedEvidence.source.source_type ?? "unknown")} · ${String(selectedEvidence.source.source_identifier ?? "n/a")}`}
            mono
          />
          <KvRow
            label="Acquisition Tool &amp; Authority"
            value={
              <div>
                <div className="mono">
                  {String(selectedEvidence.source.acquisition_tool ?? "n/a")} v{String(selectedEvidence.source.acquisition_tool_version ?? "0")}
                </div>
                <div style={{ fontSize: "0.73rem", color: "var(--text-muted)", marginTop: "0.1rem" }}>
                  {String(selectedEvidence.source.acquisition_authority ?? "Not recorded")}
                </div>
              </div>
            }
          />
          <KvRow
            label="Size &amp; Acquisition Time"
            value={`${formatBytes(selectedEvidence.size_bytes)} · ${selectedEvidence.created_at}`}
            mono
          />
          <KvRow
            label="Storage Protection"
            value={
              <div style={{ display: "grid", gap: "0.25rem" }}>
                <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                  <StatusBadge tone="readonly">
                    {selectedEvidence.object_version ? "Versioned Vault" : "LocalDevVault (Non-WORM)"}
                  </StatusBadge>
                  <StatusBadge tone={selectedEvidence.legal_hold ? "unverified" : "verified"}>
                    {selectedEvidence.legal_hold ? "Legal Hold Active" : "No Hold"}
                  </StatusBadge>
                </div>
                {selectedEvidence.object_version && (
                  <span className="mono" style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>
                    Version: {selectedEvidence.object_version}
                  </span>
                )}
                {selectedEvidence.retain_until && (
                  <span className="mono" style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>
                    Retain until: {selectedEvidence.retain_until}
                  </span>
                )}
              </div>
            }
          />
          <KvRow
            label="Current Custodian"
            value={<span className="badge">{selectedEvidence.current_custodian}</span>}
          />
          {custody && (
            <KvRow
              label="Custody Ledger"
              value={
                <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", alignItems: "center" }}>
                  <span>{custody.events.length} signed event(s)</span>
                  <StatusBadge tone={custody.uncheckpointed_tail_count > 0 ? "unverified" : "verified"} showIcon={false}>
                    tail: {custody.uncheckpointed_tail_count}
                  </StatusBadge>
                </div>
              }
            />
          )}

          <div style={{ display: "grid", gap: "0.42rem", marginTop: "0.85rem" }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => void onExportManifest()}>
              Export Signed Manifest
            </button>
            <button type="button" className="btn btn-sm" onClick={onOpenCustody}>
              Inspect Custody Ledger
            </button>
            <button type="button" className="btn btn-sm" onClick={onOpenCopilot}>
              Ask Nexus Copilot
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
