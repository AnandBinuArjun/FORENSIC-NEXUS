
"use client";

import React from "react";
import { API_BASE } from "@/lib/api";
import { useWorkspace } from "@/lib/workspace-context";
import { KvRow, StatusBadge } from "@/components/ui/Primitives";

export default function SystemHealthPage() {
  const { apiHealth, dbReady, methods, refreshHealth, identity } = useWorkspace();

  const validatedCount = methods.filter(
    (m) => m.validation_status.toLowerCase().includes("validated") && !m.validation_status.toLowerCase().includes("unvalidated"),
  ).length;
  const blockedCount = methods.length - validatedCount;

  return (
    <div>
      <header className="editorial-header">
        <div>
          <div className="editorial-kicker">NEXUS // OPERATIONAL TELEMETRY &amp; GOVERNANCE</div>
          <h1 className="editorial-title">System Health &amp; Security Posture</h1>
          <p className="card-subtitle">
            Live readiness probes and honest disclosure of storage protection, cryptographic custody, and AI governance boundaries.
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => void refreshHealth()}>
          Re-probe Endpoints
        </button>
      </header>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">API Liveness (/healthz)</div>
          <div className="kpi-value" style={{ fontSize: "1.15rem", marginTop: "0.35rem" }}>
            <StatusBadge tone={apiHealth === "healthy" ? "verified" : apiHealth === "offline" ? "failed" : "pending"}>
              {apiHealth.toUpperCase()}
            </StatusBadge>
          </div>
          <div className="kpi-meta mono">{API_BASE}/healthz</div>
        </div>

        <div className="kpi-card kpi-ok">
          <div className="kpi-label">Database Readiness (/readyz)</div>
          <div className="kpi-value" style={{ fontSize: "1.15rem", marginTop: "0.35rem" }}>
            <StatusBadge tone={dbReady === "ready" ? "verified" : dbReady === "degraded" ? "failed" : "pending"}>
              {dbReady.toUpperCase()}
            </StatusBadge>
          </div>
          <div className="kpi-meta mono">{API_BASE}/readyz</div>
        </div>

        <div className="kpi-card kpi-analysis">
          <div className="kpi-label">Validated Adapters</div>
          <div className="kpi-value">{validatedCount}</div>
          <div className="kpi-meta">Active in Method Register</div>
        </div>

        <div className="kpi-card kpi-warn">
          <div className="kpi-label">Blocked / Unvalidated</div>
          <div className="kpi-value">{blockedCount}</div>
          <div className="kpi-meta">Requires host tools or validation</div>
        </div>
      </div>

      <div className="grid-2">
        <section className="card" aria-labelledby="sec-posture-heading">
          <div className="card-header">
            <div>
              <h2 id="sec-posture-heading" className="card-title">
                Enforced Security &amp; Integrity Controls
              </h2>
              <p className="card-subtitle">Server-side controls that cannot be bypassed by frontend state</p>
            </div>
          </div>
          <KvRow label="Database Isolation" value={<StatusBadge tone="verified">PostgreSQL 16 FORCE ROW LEVEL SECURITY</StatusBadge>} />
          <KvRow label="Cross-Case Access Masking" value="Non-members receive 404 Not Found; insufficient role receives 403 Forbidden" />
          <KvRow label="Custody Cryptography" value="RFC 8785 JCS canonicalisation + SHA-256 hash chain + Ed25519 signatures" />
          <KvRow label="External Cloud AI Egress" value={<StatusBadge tone="unverified">CLOUD_AI_ENABLED=false (Disabled by default)</StatusBadge>} />
          <KvRow label="Parser Execution Model" value="Read-only evidence mounts, shell=False allowlisted binaries, no-network sandbox" />
          <KvRow label="Active Session Identity" value={identity ? `${identity.subject} (tenant: ${identity.tenantId})` : "Unauthenticated"} mono />
        </section>

        <section className="card" aria-labelledby="storage-disclosure-heading">
          <div className="card-header">
            <div>
              <h2 id="storage-disclosure-heading" className="card-title">
                Evidence Storage &amp; Standards Disclosure
              </h2>
              <p className="card-subtitle">Honest operational boundaries for lab vs production deployments</p>
            </div>
          </div>
          <div className="alert alert-warn">
            <strong>Storage Mode Distinction:</strong> Local development vaults (<code>LocalDevVault</code>) enforce read-only file modes and SHA-256 verification but are <strong>not</strong> compliance-mode WORM object storage. Production deployments require S3/MinIO Object Lock in Compliance Mode with immutable retention policies.
          </div>
          <KvRow
            label="Standards Alignment (Design Targets)"
            value="ISO/IEC 27037, ISO/IEC 27041, ISO/IEC 27042, ISO/IEC 27043, ISO/IEC 17025, NIST SP 800-86, UK FSR Code"
          />
          <KvRow
            label="Accreditation Notice"
            value="ForensicNexus is open-source software (Apache-2.0). Alignment targets do not constitute formal laboratory accreditation or legal admissibility certification."
          />
          <KvRow
            label="Telemetry &amp; Privacy"
            value="Zero outbound telemetry by default. Offline verification supported via tools/verify_manifest.py and tools/verify_report.py."
          />
        </section>
      </div>
    </div>
  );
}
