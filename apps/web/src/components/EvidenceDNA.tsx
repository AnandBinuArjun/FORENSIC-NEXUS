"use client";

import React, { useState } from "react";
import { IconCheck, IconCopy } from "@/components/ui/Icons";
import { formatBytes } from "@/lib/api";

/**
 * NEXUS Evidence DNA — Deterministic visual fingerprint derived from SHA-256.
 * Explicitly labelled as a visual representation of the hash (not an additional cryptographic proof).
 * Always preserves full 64-character SHA-256 and one-click copy.
 */
export function EvidenceDNA({
  sha256,
  filename,
  evidenceId,
  sizeBytes,
  sourceType,
  custodyCount,
}: {
  sha256: string | null;
  filename: string;
  evidenceId?: string;
  sizeBytes?: number | null;
  sourceType?: string;
  custodyCount?: number;
}) {
  const [copied, setCopied] = useState(false);
  const clean = (sha256 ?? "").toLowerCase().replace(/[^0-9a-f]/g, "");
  const bars = Array.from({ length: 16 }, (_, i) => {
    const chunk = clean.slice(i * 4, i * 4 + 4);
    const val = chunk.length === 4 ? parseInt(chunk, 16) : 0;
    const height = 8 + (val % 24);
    const colour = i % 3 === 0 ? "var(--evidence)" : i % 3 === 1 ? "var(--analysis)" : "var(--ai)";
    return { x: i * 16 + 4, height, colour };
  });

  async function handleCopy() {
    if (!sha256) return;
    try {
      await navigator.clipboard.writeText(sha256);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      style={{
        background: "var(--code-bg)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-md)",
        padding: "0.7rem 0.8rem",
        marginBottom: "0.8rem",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.45rem" }}>
        <span className="kv-label">Evidence DNA Fingerprint</span>
        <button
          type="button"
          className="btn btn-sm"
          style={{ padding: "0.18rem 0.5rem", fontSize: "0.7rem" }}
          onClick={() => void handleCopy()}
          disabled={!sha256}
        >
          {copied ? <IconCheck size={12} /> : <IconCopy size={12} />}
          <span>{copied ? "Copied SHA-256" : "Copy SHA-256"}</span>
        </button>
      </div>

      <svg
        width="100%"
        height="36"
        viewBox="0 0 260 36"
        role="img"
        aria-label={`Deterministic SHA-256 visual fingerprint for ${filename}`}
      >
        {bars.map((b, idx) => (
          <rect key={idx} x={b.x} y={34 - b.height} width="10" height={b.height} rx="2" fill={b.colour} opacity="0.9" />
        ))}
      </svg>

      <div className="mono" style={{ fontSize: "0.68rem", color: "var(--text)", marginTop: "0.4rem", userSelect: "all" }}>
        {sha256 ?? "SHA-256 pending finalisation"}
      </div>

      {(evidenceId || sizeBytes !== undefined || sourceType || custodyCount !== undefined) && (
        <div
          style={{
            display: "flex",
            gap: "0.4rem",
            flexWrap: "wrap",
            marginTop: "0.45rem",
            paddingTop: "0.4rem",
            borderTop: "1px solid var(--border-subtle)",
            fontSize: "0.68rem",
            color: "var(--text-muted)",
          }}
        >
          {sourceType && <span className="mono">{sourceType}</span>}
          {sizeBytes !== undefined && <span>&middot; {formatBytes(sizeBytes)}</span>}
          {custodyCount !== undefined && <span>&middot; {custodyCount} custody event(s)</span>}
        </div>
      )}

      <div style={{ fontSize: "0.65rem", color: "var(--text-muted)", marginTop: "0.3rem" }}>
        Visual hash representation only — not an additional cryptographic verification mechanism. Primary verification is the full 64-char SHA-256 digest above.
      </div>
    </div>
  );
}
