"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

interface ChecksumCopyProps {
  label: string;
  value: string;
}

export function ChecksumCopy({ label, value }: ChecksumCopyProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div style={{ position: "relative" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "0.5rem",
          gap: "0.75rem",
        }}
      >
        <span className="mono" style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 600 }}>
          {label}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="btn btn-secondary"
          style={{ minHeight: "34px", padding: "0.3rem 0.7rem", fontSize: "0.78rem" }}
          aria-label={`Copy ${label}`}
        >
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre className="code-block">{value}</pre>
    </div>
  );
}
