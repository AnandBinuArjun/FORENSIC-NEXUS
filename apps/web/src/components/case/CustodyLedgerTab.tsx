"use client";

import React, { useState } from "react";
import { apiFetch, CustodyChainResponse, EvidenceItem } from "@/lib/api";
import { CopyHashChip, EmptyState, StatusBadge } from "@/components/ui/Primitives";

export function CustodyLedgerTab({
  caseId,
  token,
  selectedEvidence,
  custody,
  manifestJson,
  onExportManifest,
  onRefreshEvidence,
  onStatus,
  onError,
}: {
  caseId: string;
  token: string;
  selectedEvidence: EvidenceItem | null;
  custody: CustodyChainResponse | null;
  manifestJson: string | null;
  onExportManifest: () => Promise<void>;
  onRefreshEvidence: () => Promise<void>;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [holdReason, setHoldReason] = useState("");
  const [releaseReason, setReleaseReason] = useState("");
  const [transferTo, setTransferTo] = useState("");
  const [transferReason, setTransferReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!selectedEvidence || !custody) {
    return (
      <section className="card">
        <EmptyState
          title="No evidence item selected"
          description="Select an evidence item from the Evidence Tree to inspect its append-only Ed25519 custody ledger and checkpoints."
        />
      </section>
    );
  }

  async function handlePlaceHold(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEvidence) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/v1/cases/${caseId}/evidence/${selectedEvidence.id}/hold`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: holdReason.trim() }),
      });
      setHoldReason("");
      onStatus("Legal hold placed and recorded in custody ledger.");
      await onRefreshEvidence();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to place legal hold");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReleaseHold(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEvidence) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/v1/cases/${caseId}/evidence/${selectedEvidence.id}/hold/release`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: releaseReason.trim() }),
      });
      setReleaseReason("");
      onStatus("Legal hold release recorded (requires distinct owner approval).");
      await onRefreshEvidence();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to release legal hold");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOfferTransfer(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEvidence) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/v1/cases/${caseId}/evidence/${selectedEvidence.id}/transfers`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to_custodian: transferTo.trim(), reason: transferReason.trim() }),
      });
      setTransferTo("");
      setTransferReason("");
      onStatus(`Custody transfer offered to ${transferTo.trim()} (awaiting recipient acceptance).`);
      await onRefreshEvidence();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to offer transfer");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: "0.95rem" }}>
      <section className="card" style={{ marginBottom: 0 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Cryptographic Chain-of-Custody Ledger</h2>
            <p className="card-subtitle">
              Append-only RFC 8785 JCS + SHA-256 hash chain + Ed25519 signatures for {String(selectedEvidence.source.filename ?? selectedEvidence.id)}
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
            <StatusBadge tone={custody.chain_valid ? "verified" : "failed"}>
              {custody.chain_valid ? "CHAIN & SIGNATURES VALID" : "INTEGRITY FAILURE DETECTED"}
            </StatusBadge>
            <StatusBadge tone={custody.uncheckpointed_tail_count > 0 ? "unverified" : "verified"}>
              Uncheckpointed tail: {custody.uncheckpointed_tail_count}
            </StatusBadge>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => void onExportManifest()}>
              Export Signed Manifest
            </button>
          </div>
        </div>

        {!custody.chain_valid && (
          <div role="alert" className="alert alert-error">
            <strong>Cryptographic Verification Alert:</strong> One or more sequence links or Ed25519 signatures failed server verification. Preserve state and escalate immediately.
          </div>
        )}

        <div className="custody-ledger" aria-label="Connected cryptographic custody sequence">
          {custody.events.map((ev, idx) => {
            const prevSeq = idx > 0 ? custody.events[idx - 1].seq : 0;
            const seqGap = idx > 0 && ev.seq !== prevSeq + 1;
            return (
              <article key={ev.seq} className={`custody-node ${seqGap || !custody.chain_valid ? "custody-node-invalid" : ""}`}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.45rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                    <span className="kbd">SEQ #{ev.seq}</span>
                    <strong>{String(ev.payload.action ?? "event").toUpperCase()}</strong>
                    <span className="badge">{String(ev.payload.actor ?? "unknown")}</span>
                    {seqGap && <StatusBadge tone="failed">SEQUENCE GAP</StatusBadge>}
                  </div>
                  <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
                    <StatusBadge tone="info" showIcon={false}>
                      Key: {ev.key_id}
                    </StatusBadge>
                    <span className="mono" style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                      {ev.created_at}
                    </span>
                  </div>
                </div>

                {Boolean(ev.payload.reason) && (
                  <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "0.45rem" }}>
                    {String(ev.payload.reason)}
                  </div>
                )}

                <div style={{ display: "grid", gap: "0.28rem" }}>
                  <CopyHashChip label="Prev Hash" value={ev.prev_hash} />
                  <CopyHashChip label="Event Hash" value={ev.event_hash} />
                  <CopyHashChip label="Ed25519 Sig" value={ev.signature_b64} />
                </div>
              </article>
            );
          })}
        </div>

        {custody.checkpoints.length > 0 && (
          <div style={{ marginTop: "1rem", paddingTop: "0.85rem", borderTop: "1px solid var(--border-subtle)" }}>
            <h3 className="card-title" style={{ fontSize: "0.86rem", marginBottom: "0.5rem" }}>
              External Integrity Checkpoints ({custody.checkpoints.length})
            </h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Last Seq</th>
                    <th>Checkpoint Hash</th>
                    <th>External Ref</th>
                    <th>Key ID</th>
                    <th>Recorded At</th>
                  </tr>
                </thead>
                <tbody>
                  {custody.checkpoints.map((cp) => (
                    <tr key={cp.id}>
                      <td className="mono">#{cp.last_seq}</td>
                      <td><CopyHashChip value={cp.checkpoint_hash} /></td>
                      <td className="mono" style={{ fontSize: "0.72rem" }}>{cp.external_ref}</td>
                      <td><span className="badge">{cp.key_id}</span></td>
                      <td className="mono" style={{ fontSize: "0.72rem" }}>{cp.created_at}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <div className="grid-2">
        <section className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h3 className="card-title">Legal Hold Governance</h3>
              <p className="card-subtitle">Dual-owner separation of duties enforced server-side for hold release</p>
            </div>
            <StatusBadge tone={selectedEvidence.legal_hold ? "unverified" : "verified"}>
              {selectedEvidence.legal_hold ? "HOLD ACTIVE" : "NO HOLD"}
            </StatusBadge>
          </div>
          <form onSubmit={handlePlaceHold} style={{ display: "grid", gap: "0.5rem", marginBottom: "0.8rem" }}>
            <label htmlFor="hold-reason" className="label">Place Legal Hold (Owner)</label>
            <input
              id="hold-reason"
              className="input"
              placeholder="Legal hold justification / docket reference..."
              required
              value={holdReason}
              onChange={(e) => setHoldReason(e.target.value)}
            />
            <button type="submit" className="btn btn-danger btn-sm" disabled={submitting}>
              Place Legal Hold
            </button>
          </form>
          {selectedEvidence.legal_hold && (
            <form onSubmit={handleReleaseHold} style={{ display: "grid", gap: "0.5rem", paddingTop: "0.7rem", borderTop: "1px solid var(--border-subtle)" }}>
              <label htmlFor="release-reason" className="label">Request / Approve Hold Release (Distinct Owner Required)</label>
              <input
                id="release-reason"
                className="input"
                placeholder="Release authorisation reference..."
                required
                value={releaseReason}
                onChange={(e) => setReleaseReason(e.target.value)}
              />
              <button type="submit" className="btn btn-sm" disabled={submitting}>
                Submit Hold Release
              </button>
            </form>
          )}
        </section>

        <section className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h3 className="card-title">Two-Step Custody Transfer</h3>
              <p className="card-subtitle">Offer custody to another authorised custodian; recipient must accept</p>
            </div>
          </div>
          <form onSubmit={handleOfferTransfer} style={{ display: "grid", gap: "0.55rem" }}>
            <div>
              <label htmlFor="transfer-to" className="label">Recipient Custodian Subject</label>
              <input
                id="transfer-to"
                className="input"
                placeholder="e.g. custodian_b"
                required
                value={transferTo}
                onChange={(e) => setTransferTo(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="transfer-reason" className="label">Transfer Reason</label>
              <input
                id="transfer-reason"
                className="input"
                placeholder="e.g. Shift handover / lab analysis"
                required
                value={transferReason}
                onChange={(e) => setTransferReason(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-sm" disabled={submitting}>
              Offer Custody Transfer
            </button>
          </form>
        </section>
      </div>

      {manifestJson && (
        <section className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h3 className="card-title">Exported Signed Offline Custody Manifest</h3>
              <p className="card-subtitle">
                Verify independently offline: <code>python tools/verify_manifest.py --manifest manifest.json</code>
              </p>
            </div>
          </div>
          <pre className="mono" style={{ background: "var(--code-bg)", padding: "0.75rem", borderRadius: "var(--radius-md)", maxHeight: "240px", overflow: "auto", margin: 0 }}>
            {manifestJson}
          </pre>
        </section>
      )}
    </div>
  );
}
