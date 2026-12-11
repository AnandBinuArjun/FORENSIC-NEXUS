"use client";

import React from "react";
import { API_BASE, VerificationState } from "@/lib/api";
import { useWorkspace } from "@/lib/workspace-context";
import { EmptyState, KvRow, SemanticTone, StatusBadge } from "@/components/ui/Primitives";

function postureTone(state: VerificationState): SemanticTone {
  switch (state) {
    case "VERIFIED":
      return "verified";
    case "CONFIGURED":
      return "info";
    case "DEGRADED":
    case "UNVERIFIED":
    case "STALE":
      return "unverified";
    case "BLOCKED":
    case "UNAVAILABLE":
      return "blocked";
    case "FAILED":
      return "failed";
    default:
      return "neutral";
  }
}

export default function SystemHealthPage() {
  const { token, apiHealth, dbReady, methods, securityPosture, refreshHealth, identity } = useWorkspace();

  const validatedCount = methods.filter(
    (m) => m.validation_status.toLowerCase().includes("validated") && !m.validation_status.toLowerCase().includes("unvalidated"),
  ).length;
  const blockedCount = methods.length - validatedCount;

  return (
    <div>
      <header className="editorial-header">
        <div>
          <div className="editorial-kicker">NEXUS // TRUTHFUL SECURITY TELEMETRY &amp; GOVERNANCE</div>
          <h1 className="editorial-title">System Health &amp; Security Posture</h1>
          <p className="card-subtitle">
            Live backend-inspected runtime telemetry distinguishing verified controls from static configuration and development limitations.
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
          <div className="kpi-meta mono">
            Engine: {securityPosture ? securityPosture.database_engine : "authenticate to inspect"}
          </div>
        </div>

        <div className="kpi-card kpi-analysis">
          <div className="kpi-label">Validated Adapters</div>
          <div className="kpi-value">{validatedCount}</div>
          <div className="kpi-meta">Source: GET /api/v1/methods</div>
        </div>

        <div className="kpi-card kpi-warn">
          <div className="kpi-label">Blocked / Unvalidated</div>
          <div className="kpi-value">{blockedCount}</div>
          <div className="kpi-meta">Requires host tools or validation</div>
        </div>
      </div>

      <section className="card" aria-labelledby="runtime-posture-heading">
        <div className="card-header">
          <div>
            <h2 id="runtime-posture-heading" className="card-title">
              Runtime Security Posture (GET /api/v1/system/security-posture)
            </h2>
            <p className="card-subtitle">
              {securityPosture
                ? `Environment: ${securityPosture.environment} · Auth: ${securityPosture.auth_mode} · Verified at: ${securityPosture.verified_at}`
                : "Restricted to authenticated sessions — public probes expose liveness/readiness only"}
            </p>
          </div>
          {securityPosture && (
            <StatusBadge tone="info" showIcon={false}>
              Storage: {securityPosture.evidence_storage_backend}
            </StatusBadge>
          )}
        </div>

        {!token ? (
          <EmptyState
            title="Authentication required for runtime security telemetry"
            description="Sign in via the Command Centre to inspect backend-verified database RLS, storage backend, custody signing key ID, and AI policy posture."
          />
        ) : !securityPosture ? (
          <EmptyState
            title="Security posture telemetry unavailable"
            description="Unable to reach GET /api/v1/system/security-posture. Click Re-probe Endpoints to retry."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Control</th>
                  <th>State</th>
                  <th>Source</th>
                  <th>Observed Runtime Summary &amp; Limitations</th>
                </tr>
              </thead>
              <tbody>
                {securityPosture.controls.map((ctrl) => (
                  <tr key={ctrl.id}>
                    <td><strong>{ctrl.label}</strong></td>
                    <td>
                      <StatusBadge tone={postureTone(ctrl.status)}>{ctrl.status}</StatusBadge>
                    </td>
                    <td className="mono" style={{ fontSize: "0.72rem" }}>{ctrl.verification_source}</td>
                    <td>
                      <div style={{ fontSize: "0.8rem" }}>{ctrl.summary}</div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "0.18rem" }}>
                        {ctrl.limitations}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid-2">
        <section className="card" aria-labelledby="storage-disclosure-heading" style={{ marginBottom: 0 }}>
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
        </section>

        <section className="card" aria-labelledby="session-info-heading" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 id="session-info-heading" className="card-title">
                Session &amp; Cryptographic Context
              </h2>
              <p className="card-subtitle">Sanitised runtime identifiers (private keys &amp; secrets never exposed)</p>
            </div>
          </div>
          <KvRow label="Active Session Identity" value={identity ? `${identity.subject} (tenant: ${identity.tenantId})` : "Unauthenticated"} mono />
          <KvRow label="Active Signing Key ID" value={securityPosture?.active_signing_key_id ?? "Authenticate to inspect"} mono />
          <KvRow label="Database Engine" value={securityPosture?.database_engine ?? "Authenticate to inspect"} mono />
          <KvRow label="Telemetry &amp; Privacy" value="Zero outbound telemetry by default. Offline verification supported via tools/verify_manifest.py and tools/verify_report.py." />
        </section>
      </div>
    </div>
  );
}
