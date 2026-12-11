"use client";

import React, { useMemo, useState } from "react";
import {
  apiFetch,
  ArtefactItem,
  downloadSignedReport,
  FindingClassification,
  FindingItem,
  ReportExportFormat,
  ReportItem,
} from "@/lib/api";
import { IconDownload } from "@/components/ui/Icons";
import { CopyHashChip, EmptyState, mapStatusToTone, StatusBadge } from "@/components/ui/Primitives";

const EXPORT_FORMATS: Array<{ id: ReportExportFormat; label: string }> = [
  { id: "json", label: "JSON" },
  { id: "markdown", label: "Markdown" },
  { id: "html", label: "HTML" },
  { id: "pdf", label: "PDF" },
  { id: "docx", label: "DOCX" },
];

export function FindingsReportsTab({
  caseId,
  token,
  artefacts,
  findings,
  reports,
  onRefreshAll,
  onStatus,
  onError,
}: {
  caseId: string;
  token: string;
  artefacts: ArtefactItem[];
  findings: FindingItem[];
  reports: ReportItem[];
  onRefreshAll: () => Promise<void>;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [claim, setClaim] = useState("");
  const [classification, setClassification] = useState<FindingClassification>("observed_fact");
  const [artefactId, setArtefactId] = useState(artefacts[0]?.id ?? "");
  const [rationale, setRationale] = useState("");
  const [competingText, setCompetingText] = useState("");
  const [creatingFinding, setCreatingFinding] = useState(false);

  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewReason, setReviewReason] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const [reportTitle, setReportTitle] = useState("");
  const [reportLimitations, setReportLimitations] = useState(
    "Report reflects only independently approved findings linked to verified case artefacts.",
  );
  const [generatingReport, setGeneratingReport] = useState(false);
  const [exportingKey, setExportingKey] = useState<string | null>(null);

  const approvedFindings = useMemo(
    () => findings.filter((f) => f.status === "approved"),
    [findings],
  );

  async function handleCreateFinding(e: React.FormEvent) {
    e.preventDefault();
    const targetArtefact = artefactId || artefacts[0]?.id || "";
    if (!targetArtefact) return;
    setCreatingFinding(true);
    try {
      const competing = competingText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      await apiFetch(`/api/v1/cases/${caseId}/findings`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          claim: claim.trim(),
          classification,
          source_artefact_ids: [targetArtefact],
          rationale: rationale.trim(),
          competing_explanations: competing,
        }),
      });
      setClaim("");
      setRationale("");
      setCompetingText("");
      onStatus("Draft finding created — awaiting independent peer review (reviewer must differ from author).");
      await onRefreshAll();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to create draft finding");
    } finally {
      setCreatingFinding(false);
    }
  }

  async function handleReview(finding: FindingItem, decision: "approved" | "rejected") {
    if (!reviewReason.trim()) {
      onError("Please provide a written peer-review rationale.");
      return;
    }
    setSubmittingReview(true);
    try {
      await apiFetch(`/api/v1/cases/${caseId}/findings/${finding.id}/review`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          reason: reviewReason.trim(),
          revision: finding.revision,
        }),
      });
      setReviewingId(null);
      setReviewReason("");
      onStatus(`Finding ${decision} via independent peer review.`);
      await onRefreshAll();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Peer review failed");
    } finally {
      setSubmittingReview(false);
    }
  }

  async function handleGenerateReport(e: React.FormEvent) {
    e.preventDefault();
    if (approvedFindings.length === 0) {
      onError("At least one independently approved finding is required to generate an Ed25519-signed report.");
      return;
    }
    setGeneratingReport(true);
    try {
      await apiFetch(`/api/v1/cases/${caseId}/reports`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: reportTitle.trim(),
          finding_ids: approvedFindings.map((f) => f.id),
          template_version: "1.0",
          limitations: reportLimitations.trim(),
        }),
      });
      setReportTitle("");
      onStatus("Ed25519-signed forensic report generated and bound to canonical manifest hash.");
      await onRefreshAll();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to generate signed report");
    } finally {
      setGeneratingReport(false);
    }
  }

  async function handleExport(reportId: string, format: ReportExportFormat) {
    const key = `${reportId}:${format}`;
    setExportingKey(key);
    try {
      const res = await downloadSignedReport(caseId, reportId, format, token);
      onStatus(`Exported ${res.filename} (${format.toUpperCase()}).`);
    } catch (err) {
      onError(err instanceof Error ? err.message : `Failed to export ${format}`);
    } finally {
      setExportingKey(null);
    }
  }

  return (
    <div style={{ display: "grid", gap: "0.95rem" }}>
      <div className="grid-2">
        <section className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Draft Cited Finding</h2>
              <p className="card-subtitle">Every finding must cite a verified artefact and document competing explanations</p>
            </div>
          </div>

          <form onSubmit={handleCreateFinding} style={{ display: "grid", gap: "0.62rem" }}>
            <div>
              <label htmlFor="finding-claim" className="label">Factual Assertion / Claim</label>
              <textarea
                id="finding-claim"
                className="textarea"
                rows={3}
                placeholder="State the observed fact or forensic inference clearly..."
                required
                value={claim}
                onChange={(e) => setClaim(e.target.value)}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
              <div>
                <label htmlFor="finding-class" className="label">Assertion Class</label>
                <select
                  id="finding-class"
                  className="select"
                  value={classification}
                  onChange={(e) => setClassification(e.target.value as FindingClassification)}
                >
                  <option value="observed_fact">Observed Fact</option>
                  <option value="inference">Inference</option>
                  <option value="hypothesis">Hypothesis</option>
                  <option value="unknown">Unknown</option>
                </select>
              </div>
              <div>
                <label htmlFor="finding-artefact" className="label">Supporting Artefact</label>
                <select
                  id="finding-artefact"
                  className="select"
                  value={artefactId || artefacts[0]?.id || ""}
                  onChange={(e) => setArtefactId(e.target.value)}
                  required
                >
                  {artefacts.length === 0 && <option value="">No artefacts extracted</option>}
                  {artefacts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.id.slice(0, 8)} ({JSON.stringify(a.locator).slice(0, 32)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="finding-rationale" className="label">Analytical Rationale</label>
              <textarea
                id="finding-rationale"
                className="textarea"
                rows={2}
                placeholder="Explain how the cited artefact supports this assertion..."
                required
                value={rationale}
                onChange={(e) => setRationale(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="finding-competing" className="label">Competing Explanations (one per line, optional)</label>
              <textarea
                id="finding-competing"
                className="textarea"
                rows={2}
                placeholder="Alternative benign or administrative explanations considered..."
                value={competingText}
                onChange={(e) => setCompetingText(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={creatingFinding || artefacts.length === 0}>
              {creatingFinding ? "Saving Draft..." : "Save Draft Finding"}
            </button>
          </form>
        </section>

        <section className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Forensic Report Studio</h2>
              <p className="card-subtitle">
                Ed25519-signed reports bind only independently approved findings ({approvedFindings.length} eligible)
              </p>
            </div>
            <StatusBadge tone={approvedFindings.length > 0 ? "verified" : "unverified"}>
              {approvedFindings.length} Approved
            </StatusBadge>
          </div>

          <form onSubmit={handleGenerateReport} style={{ display: "grid", gap: "0.65rem", marginBottom: "1rem" }}>
            <div>
              <label htmlFor="report-title" className="label">Report Title</label>
              <input
                id="report-title"
                className="input"
                placeholder="e.g. Formal Examination Report — IR-2026-001"
                required
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="report-limitations" className="label">Scope &amp; Methodological Limitations</label>
              <textarea
                id="report-limitations"
                className="textarea"
                rows={2}
                required
                value={reportLimitations}
                onChange={(e) => setReportLimitations(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={generatingReport || approvedFindings.length === 0}>
              {generatingReport ? "Signing Report..." : "Generate Ed25519-Signed Report"}
            </button>
          </form>

          {reports.length === 0 ? (
            <EmptyState
              title="No signed reports generated yet"
              description="Approve at least one cited finding via independent peer review to generate a signed report."
            />
          ) : (
            <div>
              <div className="kv-label" style={{ marginBottom: "0.45rem" }}>
                Signed Forensic Reports ({reports.length})
              </div>
              {reports.map((r) => (
                <div key={r.id} className="cert-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.4rem" }}>
                    <strong>{r.title}</strong>
                    <StatusBadge tone="verified">Ed25519 &middot; {r.key_id}</StatusBadge>
                  </div>
                  <div style={{ marginBottom: "0.5rem" }}>
                    <CopyHashChip label="Manifest SHA-256" value={r.manifest_hash} />
                  </div>
                  <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", marginBottom: "0.45rem" }}>
                    {EXPORT_FORMATS.map((fmt) => {
                      const busy = exportingKey === `${r.id}:${fmt.id}`;
                      return (
                        <button
                          key={fmt.id}
                          type="button"
                          className="btn btn-sm"
                          disabled={busy}
                          onClick={() => void handleExport(r.id, fmt.id)}
                        >
                          <IconDownload size={12} />
                          <span>{busy ? "..." : fmt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mono" style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>
                    Offline verify: python tools/verify_report.py --report exported_report.json
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Findings & Independent Peer Review Queue */}
      <section className="card" style={{ marginBottom: 0 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Findings &amp; Independent Peer-Review Queue ({findings.length})</h2>
            <p className="card-subtitle">Separation of duties enforced server-side: authors cannot approve their own findings (HTTP 409)</p>
          </div>
        </div>

        {findings.length === 0 ? (
          <EmptyState
            title="No findings drafted yet"
            description="Create a cited finding linked to a verified artefact above."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Claim &amp; Rationale</th>
                  <th>Class</th>
                  <th>Status</th>
                  <th>Author / Reviewer</th>
                  <th>Peer Review</th>
                </tr>
              </thead>
              <tbody>
                {findings.map((f) => (
                  <React.Fragment key={f.id}>
                    <tr>
                      <td style={{ maxWidth: "360px" }}>
                        <div style={{ fontWeight: 600 }}>{String(f.body.claim ?? "")}</div>
                        {Boolean(f.body.rationale) && (
                          <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.18rem" }}>
                            {String(f.body.rationale)}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className="badge">{String(f.body.classification ?? "")}</span>
                      </td>
                      <td>
                        <StatusBadge tone={mapStatusToTone(f.status)}>{f.status}</StatusBadge>
                      </td>
                      <td style={{ fontSize: "0.78rem" }}>
                        <div>{f.author}</div>
                        <div style={{ color: "var(--text-muted)" }}>Rev: {f.reviewer ?? "pending"}</div>
                      </td>
                      <td>
                        {f.status === "draft" ? (
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => setReviewingId(reviewingId === f.id ? null : f.id)}
                          >
                            {reviewingId === f.id ? "Cancel" : "Review"}
                          </button>
                        ) : (
                          <span style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>Completed</span>
                        )}
                      </td>
                    </tr>
                    {reviewingId === f.id && (
                      <tr>
                        <td colSpan={5} style={{ background: "var(--surface)" }}>
                          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                            <input
                              className="input"
                              style={{ flex: 1, minWidth: "220px" }}
                              placeholder="Independent peer-review rationale..."
                              value={reviewReason}
                              onChange={(e) => setReviewReason(e.target.value)}
                            />
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={submittingReview}
                              onClick={() => void handleReview(f, "approved")}
                            >
                              Approve Finding
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              disabled={submittingReview}
                              onClick={() => void handleReview(f, "rejected")}
                            >
                              Reject Finding
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
