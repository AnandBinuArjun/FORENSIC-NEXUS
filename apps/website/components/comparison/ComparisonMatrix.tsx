"use client";

import { Download, Printer, RotateCcw, Share2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { buildComparisonCsv } from "@/lib/comparison/export";
import {
  CAPABILITIES,
  getAssessment,
  getCategories,
  getComparedProducts,
  getSourceById,
} from "@/lib/comparison/queries";
import { STATUS_META, type AssessmentRecord, type ProductRecord } from "@/lib/comparison/types";
import { CapabilityLegend } from "./CapabilityLegend";

const DEFAULT_IDS = ["forensicnexus", "autopsy", "magnet-axiom", "exterro-ftk"];

export function ComparisonMatrix() {
  const allProducts = useMemo(() => getComparedProducts(), []);
  const categories = useMemo(() => getCategories(), []);

  const [selectedIds, setSelectedIds] = useState<string[]>(DEFAULT_IDS);
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [featureQuery, setFeatureQuery] = useState<string>("");
  const [differencesOnly, setDifferencesOnly] = useState<boolean>(false);
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(false);
  const [limitationsOnly, setLimitationsOnly] = useState<boolean>(false);
  const [shareFeedback, setShareFeedback] = useState<string>("");
  const [activeCell, setActiveCell] = useState<{
    product: ProductRecord;
    capabilityName: string;
    record: AssessmentRecord;
  } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("products");
    if (!raw) return;
    const forbidden = new Set(["__proto__", "constructor", "prototype"]);
    const validIds = new Set(allProducts.map((p) => p.id));
    const parsed = raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter((id) => /^[a-z0-9-]+$/.test(id) && !forbidden.has(id) && validIds.has(id));
    if (parsed.length >= 2 && parsed.length <= 5) {
      setSelectedIds(Array.from(new Set(parsed)));
    }
  }, [allProducts]);

  const selectedProducts = useMemo(
    () =>
      selectedIds
        .map((id) => allProducts.find((p) => p.id === id))
        .filter((p): p is ProductRecord => Boolean(p)),
    [allProducts, selectedIds]
  );

  const toggleProduct = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 2 ? prev.filter((x) => x !== id) : prev;
      }
      return prev.length < 5 ? [...prev, id] : prev;
    });
  };

  const filteredCapabilities = useMemo(() => {
    const q = featureQuery.trim().toLowerCase();
    return CAPABILITIES.filter((cap) => {
      if (categoryFilter !== "ALL" && cap.category !== categoryFilter) return false;
      if (q && !cap.name.toLowerCase().includes(q) && !cap.description.toLowerCase().includes(q)) {
        return false;
      }
      const cells = selectedProducts.map((p) => getAssessment(p.id, cap.id));
      if (differencesOnly) {
        const statuses = new Set(cells.map((c) => c?.status ?? "UNKNOWN"));
        if (statuses.size <= 1) return false;
      }
      if (verifiedOnly) {
        const hasVerified = cells.some(
          (c) => c && c.validation !== "NOT_VERIFIED" && c.status !== "UNKNOWN"
        );
        if (!hasVerified) return false;
      }
      if (limitationsOnly) {
        const hasLimit = cells.some(
          (c) =>
            c &&
            ["NOT_SUPPORTED", "EXPERIMENTAL", "IMPLEMENTED_UNVALIDATED", "PARTIALLY_SUPPORTED", "UNKNOWN"].includes(
              c.status
            )
        );
        if (!hasLimit) return false;
      }
      return true;
    });
  }, [categoryFilter, featureQuery, differencesOnly, verifiedOnly, limitationsOnly, selectedProducts]);

  const handleShareUrl = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("products", selectedIds.join(","));
    window.history.replaceState({}, "", url.toString());
    try {
      await navigator.clipboard.writeText(url.toString());
      setShareFeedback("Shareable comparison URL copied.");
      setTimeout(() => setShareFeedback(""), 2200);
    } catch {
      setShareFeedback("URL updated in address bar.");
    }
  };

  const handleCsvExport = () => {
    const csv = buildComparisonCsv(selectedProducts, filteredCapabilities);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `forensicnexus-comparison-${selectedIds.join("-vs-")}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div>
      <CapabilityLegend />

      {/* Product Selector (2 to 5 products) */}
      <div className="editorial-box" style={{ marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "0.75rem", marginBottom: "0.85rem" }}>
          <div>
            <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>
              Select Platforms to Compare ({selectedProducts.length} of 5 selected · min 2)
            </p>
            <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-secondary)" }}>
              Toggle any platform below to update the comparison matrix dynamically.
            </p>
          </div>
          <div className="cta-row">
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: "38px", padding: "0.35rem 0.85rem", fontSize: "0.84rem" }}
              onClick={() => {
                setSelectedIds(DEFAULT_IDS);
                setCategoryFilter("ALL");
                setFeatureQuery("");
                setDifferencesOnly(false);
                setVerifiedOnly(false);
                setLimitationsOnly(false);
              }}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: "38px", padding: "0.35rem 0.85rem", fontSize: "0.84rem" }}
              onClick={() => void handleShareUrl()}
            >
              <Share2 size={14} aria-hidden="true" />
              <span>Share URL</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: "38px", padding: "0.35rem 0.85rem", fontSize: "0.84rem" }}
              onClick={handleCsvExport}
            >
              <Download size={14} aria-hidden="true" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: "38px", padding: "0.35rem 0.85rem", fontSize: "0.84rem" }}
              onClick={() => window.print()}
            >
              <Printer size={14} aria-hidden="true" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {shareFeedback && (
          <p role="status" className="mono" style={{ fontSize: "0.8rem", color: "var(--brand)", margin: "0 0 0.75rem 0" }}>
            {shareFeedback}
          </p>
        )}

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          {allProducts.map((prod) => {
            const active = selectedIds.includes(prod.id);
            const disabled = !active && selectedIds.length >= 5;
            return (
              <button
                key={prod.id}
                type="button"
                aria-pressed={active}
                disabled={disabled}
                onClick={() => toggleProduct(prod.id)}
                className="tab-btn"
                style={{
                  minHeight: "38px",
                  padding: "0.35rem 0.85rem",
                  fontSize: "0.84rem",
                  background: active ? "var(--text-primary)" : "var(--bg-surface)",
                  color: active ? "#ffffff" : "var(--text-primary)",
                  opacity: disabled ? 0.5 : 1,
                }}
              >
                {prod.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="editorial-box" style={{ marginBottom: "1.5rem" }}>
        <div className="grid-3" style={{ alignItems: "end" }}>
          <div>
            <label htmlFor="cmp-category" className="eyebrow" style={{ display: "block", marginBottom: "0.35rem" }}>
              Category Filter
            </label>
            <select
              id="cmp-category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={{
                width: "100%",
                minHeight: "42px",
                padding: "0.45rem 0.75rem",
                borderRadius: "6px",
                border: "1px solid var(--border-strong)",
                background: "var(--bg-surface)",
                color: "var(--text-primary)",
                font: "inherit",
              }}
            >
              <option value="ALL">All 12 Capability Categories ({CAPABILITIES.length})</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cmp-search" className="eyebrow" style={{ display: "block", marginBottom: "0.35rem" }}>
              Search Capabilities
            </label>
            <input
              id="cmp-search"
              type="search"
              placeholder="e.g. SHA-256, Volatility, RLS, AI, PDF…"
              value={featureQuery}
              onChange={(e) => setFeatureQuery(e.target.value)}
              style={{
                width: "100%",
                minHeight: "42px",
                padding: "0.45rem 0.75rem",
                borderRadius: "6px",
                border: "1px solid var(--border-strong)",
                background: "var(--bg-surface)",
                color: "var(--text-primary)",
                font: "inherit",
              }}
            />
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.9rem", alignItems: "center", minHeight: "42px" }}>
            <label style={{ display: "inline-flex", gap: "0.4rem", alignItems: "center", fontSize: "0.88rem", cursor: "pointer" }}>
              <input type="checkbox" checked={differencesOnly} onChange={(e) => setDifferencesOnly(e.target.checked)} />
              <span>Differences only</span>
            </label>
            <label style={{ display: "inline-flex", gap: "0.4rem", alignItems: "center", fontSize: "0.88rem", cursor: "pointer" }}>
              <input type="checkbox" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} />
              <span>Verified only</span>
            </label>
            <label style={{ display: "inline-flex", gap: "0.4rem", alignItems: "center", fontSize: "0.88rem", cursor: "pointer" }}>
              <input type="checkbox" checked={limitationsOnly} onChange={(e) => setLimitationsOnly(e.target.checked)} />
              <span>Limitations only</span>
            </label>
          </div>
        </div>
      </div>

      {/* Announced Filter Summary (WCAG 2.2 AA Live Region) */}
      <p
        role="status"
        aria-live="polite"
        className="mono"
        style={{ fontSize: "0.8rem", color: "var(--text-muted)", margin: "0 0 0.75rem 0" }}
      >
        Showing {filteredCapabilities.length} of {CAPABILITIES.length} capabilities across{" "}
        {selectedProducts.length} selected platforms.
      </p>

      {/* Interactive Matrix Table */}
      <div className="table-wrap" style={{ marginBottom: "1.5rem" }}>
        <table className="editorial-table">
          <thead>
            <tr>
              <th style={{ minWidth: "240px" }}>Capability ({filteredCapabilities.length})</th>
              {selectedProducts.map((prod) => (
                <th
                  key={prod.id}
                  style={{
                    minWidth: "200px",
                    background: prod.id === "forensicnexus" ? "var(--bg-sage)" : "var(--bg-elevated)",
                    color: "var(--text-primary)",
                  }}
                >
                  <div>{prod.name}</div>
                  <div style={{ fontWeight: 400, fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "none" }}>
                    {prod.licence} · {prod.version}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredCapabilities.length === 0 ? (
              <tr>
                <td colSpan={selectedProducts.length + 1} style={{ textAlign: "center", padding: "2rem" }}>
                  No capabilities match the current filter combination.
                </td>
              </tr>
            ) : (
              filteredCapabilities.map((cap) => (
                <tr key={cap.id}>
                  <td>
                    <div className="mono" style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginBottom: "0.2rem" }}>
                      {cap.category}
                    </div>
                    <strong>{cap.name}</strong>
                    <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                      {cap.description}
                    </div>
                  </td>
                  {selectedProducts.map((prod) => {
                    const cell = getAssessment(prod.id, cap.id);
                    const meta = cell ? STATUS_META[cell.status] : STATUS_META.UNKNOWN;
                    return (
                      <td
                        key={`${prod.id}-${cap.id}`}
                        style={{
                          background: prod.id === "forensicnexus" ? "rgba(232, 243, 237, 0.35)" : undefined,
                        }}
                      >
                        <div style={{ marginBottom: "0.35rem" }}>
                          <span className={`badge ${meta.badgeClass}`}>
                            <span aria-hidden="true">{meta.symbol}</span>
                            <span>{meta.short}</span>
                          </span>
                        </div>
                        <p style={{ margin: "0 0 0.35rem 0", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                          {cell?.explanation ?? "Not verified in public documentation."}
                        </p>
                        {cell && (
                          <button
                            type="button"
                            onClick={() =>
                              setActiveCell({
                                product: prod,
                                capabilityName: cap.name,
                                record: cell,
                              })
                            }
                            style={{
                              border: 0,
                              padding: 0,
                              background: "transparent",
                              color: "var(--brand)",
                              fontSize: "0.76rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              textDecoration: "underline",
                            }}
                          >
                            Sources ({cell.source_ids.length})
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Source Reference Inspector */}
      {activeCell && (
        <div className="editorial-box" role="region" aria-label="Capability source details" style={{ borderLeft: "4px solid var(--brand)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", marginBottom: "0.65rem" }}>
            <h3 style={{ margin: 0, fontFamily: "var(--font-manrope), sans-serif" }}>
              {activeCell.product.name} — {activeCell.capabilityName}
            </h3>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: "34px", padding: "0.25rem 0.7rem", fontSize: "0.8rem" }}
              onClick={() => setActiveCell(null)}
            >
              Close
            </button>
          </div>
          <p style={{ margin: "0 0 0.65rem 0", color: "var(--text-secondary)" }}>
            <strong>Status:</strong> {STATUS_META[activeCell.record.status].label} ·{" "}
            <strong>Validation:</strong> <span className="mono">{activeCell.record.validation}</span> ·{" "}
            <strong>Confidence:</strong> <span className="mono">{activeCell.record.confidence_level}</span> ·{" "}
            <strong>Checked:</strong> <span className="mono">{activeCell.record.verified_at}</span> ·{" "}
            <strong>Next Review:</strong> <span className="mono">{activeCell.record.next_review_due}</span>
          </p>
          <p style={{ margin: "0 0 0.5rem 0", fontSize: "0.86rem", color: "var(--text-muted)" }}>
            Edition: {activeCell.record.product_edition} ({activeCell.record.source_version})
          </p>
          <p style={{ margin: "0 0 0.75rem 0" }}>{activeCell.record.explanation}</p>
          <ul style={{ margin: 0, paddingLeft: "1.15rem" }}>
            {activeCell.record.source_ids.map((sid) => {
              const src = getSourceById(sid);
              if (!src) return null;
              return (
                <li key={sid}>
                  <a href={src.url} target="_blank" rel="noopener noreferrer">
                    {src.title}
                  </a>{" "}
                  <span className="mono" style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                    ({src.publisher}, verified {src.verified_at})
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
