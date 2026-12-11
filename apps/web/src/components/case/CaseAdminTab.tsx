"use client";

import React, { useState } from "react";
import { apiFetch, AuditLogItem, CaseRole, MembershipItem } from "@/lib/api";
import { EmptyState, mapStatusToTone, StatusBadge } from "@/components/ui/Primitives";

export function CaseAdminTab({
  caseId,
  token,
  memberships,
  auditLogs,
  auditBlocked,
  onRefreshAdmin,
  onStatus,
  onError,
}: {
  caseId: string;
  token: string;
  memberships: MembershipItem[];
  auditLogs: AuditLogItem[];
  auditBlocked: boolean;
  onRefreshAdmin: () => Promise<void>;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [subject, setSubject] = useState("");
  const [role, setRole] = useState<CaseRole>("examiner");
  const [granting, setGranting] = useState(false);

  async function handleGrantMembership(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim()) return;
    setGranting(true);
    try {
      await apiFetch(`/api/v1/cases/${caseId}/memberships`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: subject.trim(), role }),
      });
      setSubject("");
      onStatus(`Granted ${role} role to ${subject.trim()}.`);
      await onRefreshAdmin();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to grant case membership");
    } finally {
      setGranting(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: "0.95rem" }}>
      <div className="grid-2">
        <section className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Case RBAC Memberships ({memberships.length})</h2>
              <p className="card-subtitle">Deny-by-default case isolation enforced via PostgreSQL FORCE RLS</p>
            </div>
          </div>

          {memberships.length === 0 ? (
            <EmptyState
              title="No memberships loaded"
              description="Refresh or confirm your case access permissions."
            />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Role</th>
                    <th>Granted By</th>
                    <th>Granted At</th>
                  </tr>
                </thead>
                <tbody>
                  {memberships.map((m, idx) => (
                    <tr key={`${m.subject}-${m.role}-${idx}`}>
                      <td className="mono">{m.subject}</td>
                      <td>
                        <StatusBadge tone={m.role === "owner" ? "verified" : "info"} showIcon={false}>
                          {m.role}
                        </StatusBadge>
                      </td>
                      <td className="mono" style={{ fontSize: "0.74rem" }}>{m.granted_by}</td>
                      <td className="mono" style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{m.created_at}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Grant Case Role (Owner Only)</h2>
              <p className="card-subtitle">Least-privilege role assignment backed by server-side RBAC</p>
            </div>
          </div>

          <form onSubmit={handleGrantMembership} style={{ display: "grid", gap: "0.65rem" }}>
            <div>
              <label htmlFor="member-subject" className="label">OIDC Subject Identifier</label>
              <input
                id="member-subject"
                className="input mono"
                required
                placeholder="e.g. reviewer_alice"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="member-role" className="label">Case Role</label>
              <select
                id="member-role"
                className="select"
                value={role}
                onChange={(e) => setRole(e.target.value as CaseRole)}
              >
                <option value="examiner">examiner — Run parsers, inspect previews, draft findings</option>
                <option value="reviewer">reviewer — Independently approve/reject findings</option>
                <option value="custodian">custodian — Acquire, verify, transfer evidence</option>
                <option value="auditor">auditor — Read custody &amp; audit trails (no raw previews)</option>
                <option value="owner">owner — Full case governance &amp; signed reports</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary" disabled={granting}>
              {granting ? "Granting Role..." : "Grant Case Membership"}
            </button>
          </form>
        </section>
      </div>

      <section className="card" style={{ marginBottom: 0 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Immutable Case Audit Log ({auditLogs.length})</h2>
            <p className="card-subtitle">Access-controlled to auditor and owner roles</p>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => void onRefreshAdmin()}>
            Refresh Audit Trail
          </button>
        </div>

        {auditBlocked ? (
          <EmptyState
            title="Audit trail restricted to Auditor and Owner roles"
            description="Your current case role does not permit viewing /api/v1/cases/{caseId}/audit (HTTP 403 enforced server-side)."
          />
        ) : auditLogs.length === 0 ? (
          <EmptyState
            title="No audit records yet"
            description="Governance, acquisition, and review actions are logged here automatically."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Resource</th>
                  <th>Outcome</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="mono" style={{ fontSize: "0.72rem" }}>{log.created_at}</td>
                    <td className="mono">{log.actor}</td>
                    <td><strong>{log.action}</strong></td>
                    <td className="mono" style={{ fontSize: "0.72rem" }}>
                      {log.resource_type}:{log.resource_id.slice(0, 12)}
                    </td>
                    <td>
                      <StatusBadge tone={mapStatusToTone(log.outcome)}>{log.outcome}</StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
