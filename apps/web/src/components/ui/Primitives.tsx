"use client";

import React, { useState } from "react";
import {
  IconAlertTriangle,
  IconCheck,
  IconClock,
  IconCopy,
  IconLock,
  IconShieldAlert,
  IconShieldCheck,
  IconSparkles,
} from "@/components/ui/Icons";

export type SemanticTone =
  | "verified"
  | "unverified"
  | "pending"
  | "blocked"
  | "failed"
  | "experimental"
  | "readonly"
  | "info"
  | "ai"
  | "neutral";

const TONE_CLASS: Record<SemanticTone, string> = {
  verified: "badge badge-verified",
  unverified: "badge badge-unverified",
  pending: "badge badge-pending",
  blocked: "badge badge-blocked",
  failed: "badge badge-failed",
  experimental: "badge badge-experimental",
  readonly: "badge badge-readonly",
  info: "badge badge-info",
  ai: "badge badge-ai",
  neutral: "badge",
};

function ToneIcon({ tone }: { tone: SemanticTone }) {
  switch (tone) {
    case "verified":
      return <IconShieldCheck size={12} />;
    case "failed":
    case "blocked":
      return <IconShieldAlert size={12} />;
    case "pending":
      return <IconClock size={12} />;
    case "unverified":
    case "experimental":
      return <IconAlertTriangle size={12} />;
    case "readonly":
      return <IconLock size={12} />;
    case "ai":
      return <IconSparkles size={12} />;
    default:
      return null;
  }
}

export function StatusBadge({
  tone = "neutral",
  children,
  title,
  showIcon = true,
}: {
  tone?: SemanticTone;
  children: React.ReactNode;
  title?: string;
  showIcon?: boolean;
}) {
  return (
    <span className={TONE_CLASS[tone]} title={title}>
      {showIcon && <ToneIcon tone={tone} />}
      <span>{children}</span>
    </span>
  );
}

export function mapStatusToTone(status: string): SemanticTone {
  const s = status.toLowerCase();
  if (["verified", "completed", "approved", "validated", "lab_validated", "open", "healthy", "ok", "ready", "allowed"].includes(s)) {
    return "verified";
  }
  if (["failed", "quarantined", "rejected", "offline", "error", "denied", "disposed"].includes(s)) {
    return "failed";
  }
  if (["blocked", "tool_unavailable", "unavailable"].includes(s)) {
    return "blocked";
  }
  if (["experimental", "unvalidated", "draft", "draft_unverified"].includes(s)) {
    return "experimental";
  }
  if (["pending", "queued", "running", "checking"].includes(s)) {
    return "pending";
  }
  return "neutral";
}

export function CopyHashChip({
  value,
  label,
}: {
  value: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <span className="hash-chip-wrap">
      {label && <span className="hash-chip-label">{label}</span>}
      <code className="hash-chip">{value}</code>
      <button
        type="button"
        className="icon-btn"
        onClick={() => void onCopy()}
        aria-label={copied ? "Copied to clipboard" : `Copy ${label ?? "identifier"}`}
        title={copied ? "Copied" : `Copy ${label ?? "identifier"}`}
      >
        {copied ? <IconCheck size={12} /> : <IconCopy size={12} />}
      </button>
    </span>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state" role="status">
      <div className="empty-state-title">{title}</div>
      <p className="empty-state-desc">{description}</p>
      {action && <div style={{ marginTop: "0.75rem" }}>{action}</div>}
    </div>
  );
}

export function ErrorAlert({
  message,
  onRetry,
  onDismiss,
}: {
  message: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}) {
  return (
    <div role="alert" className="alert alert-error" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", minWidth: 0 }}>
        <IconShieldAlert size={16} />
        <span style={{ wordBreak: "break-word" }}><strong>Error:</strong> {message}</span>
      </div>
      <div style={{ display: "flex", gap: "0.4rem" }}>
        {onRetry && (
          <button type="button" className="btn btn-sm" onClick={onRetry}>
            Retry
          </button>
        )}
        {onDismiss && (
          <button type="button" className="btn btn-sm" onClick={onDismiss} aria-label="Dismiss error">
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}

export function SkeletonBlock({ height = 72 }: { height?: number }) {
  return <div className="skeleton" style={{ height }} aria-hidden="true" />;
}

export function KvRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="kv-row">
      <div className="kv-label">{label}</div>
      <div className={`kv-val ${mono ? "mono" : ""}`}>{value}</div>
    </div>
  );
}
