"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useWorkspace } from "@/lib/workspace-context";
import { EmptyState, mapStatusToTone, StatusBadge } from "@/components/ui/Primitives";

interface StudioCategory {
  id: string;
  name: string;
  description: string;
  methodPrefixes: string[];
}

const STUDIO_CATEGORIES: StudioCategory[] = [
  {
    id: "disk",
    name: "Disk Forensics",
    description: "Partition analysis, filesystem listing, and EWF/RAW image inspection via The Sleuth Kit & libewf.",
    methodPrefixes: ["disk."],
  },
  {
    id: "memory",
    name: "Memory Forensics",
    description: "Volatile RAM examination via Volatility 3. Explicitly marked Blocked if host symbols or reference dumps are absent.",
    methodPrefixes: ["memory."],
  },
  {
    id: "windows",
    name: "Windows Endpoint Forensics",
    description: "EVTX event log parsing, registry hives, prefetch, and host artefacts.",
    methodPrefixes: ["windows.", "host."],
  },
  {
    id: "browser",
    name: "Browser Forensics",
    description: "Read-only Chromium/Firefox SQLite history, downloads, and session artefacts.",
    methodPrefixes: ["browser."],
  },
  {
    id: "network",
    name: "Network & Email Forensics",
    description: "PCAP flow metadata, EML header/attachment analysis, Zeek, and TShark inspection.",
    methodPrefixes: ["network."],
  },
  {
    id: "cloud",
    name: "Cloud Forensics",
    description: "AWS CloudTrail, Azure Activity, and GCP Audit JSON/JSONL normalisation.",
    methodPrefixes: ["cloud."],
  },
  {
    id: "malware",
    name: "Static Malware Analysis",
    description: "Non-executing static PE/ELF metadata, entropy, IOC strings, YARA, and capa.",
    methodPrefixes: ["malware.", "file."],
  },
  {
    id: "mobile_ot",
    name: "Mobile & OT Evidence Imports",
    description: "Structured acquisition imports from mobile extraction tools and OT/ICS historians.",
    methodPrefixes: ["mobile_ot.", "timeline."],
  },
];

export default function ForensicStudiosPage() {
  const { methods, cases, refreshHealth } = useWorkspace();
  const [selectedStudio, setSelectedStudio] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const filteredMethods = useMemo(() => {
    return methods.filter((m) => {
      if (statusFilter !== "all" && m.validation_status.toLowerCase() !== statusFilter) return false;
      if (selectedStudio === "all") return true;
      const cat = STUDIO_CATEGORIES.find((c) => c.id === selectedStudio);
      if (!cat) return true;
      return cat.methodPrefixes.some((p) => m.method_id.startsWith(p));
    });
  }, [methods, selectedStudio, statusFilter]);

  const firstCaseId = cases[0]?.id ?? null;

  return (
    <div>
      <header className="editorial-header">
        <div>
          <div className="editorial-kicker">NEXUS // SPECIALIST FORENSIC STUDIOS</div>
          <h1 className="editorial-title">Forensic Studios &amp; Method Validation Register</h1>
          <p className="card-subtitle">
            Allowlisted, read-only parser adapters executed in no-network sandboxes. Blocked and unvalidated methods are explicitly disclosed.
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <button type="button" className="btn btn-sm" onClick={() => void refreshHealth()}>
            Refresh Register
          </button>
          {firstCaseId && (
            <Link href={`/cases/${firstCaseId}`} className="btn btn-primary btn-sm">
              Open Active Case Studio
            </Link>
          )}
        </div>
      </header>

      <div className="grid-3" style={{ marginBottom: "1.1rem" }}>
        {STUDIO_CATEGORIES.map((studio) => {
          const studioMethods = methods.filter((m) => studio.methodPrefixes.some((p) => m.method_id.startsWith(p)));
          const validated = studioMethods.filter(
            (m) => m.validation_status.toLowerCase().includes("validated") && !m.validation_status.toLowerCase().includes("unvalidated"),
          ).length;
          const isSelected = selectedStudio === studio.id;
          return (
            <button
              key={studio.id}
              type="button"
              className="card"
              onClick={() => setSelectedStudio(isSelected ? "all" : studio.id)}
              style={{
                marginBottom: 0,
                textAlign: "left",
                cursor: "pointer",
                borderColor: isSelected ? "var(--evidence)" : undefined,
                background: isSelected ? "var(--surface-selected)" : undefined,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.4rem" }}>
                <strong style={{ fontSize: "0.9rem" }}>{studio.name}</strong>
                <StatusBadge tone={validated > 0 ? "verified" : "blocked"} showIcon={false}>
                  {validated}/{studioMethods.length} ready
                </StatusBadge>
              </div>
              <p style={{ margin: 0, fontSize: "0.76rem", color: "var(--text-muted)", lineHeight: 1.45 }}>
                {studio.description}
              </p>
            </button>
          );
        })}
      </div>

      <section className="card" aria-labelledby="register-heading">
        <div className="card-header">
          <div>
            <h2 id="register-heading" className="card-title">
              Live Forensic Method Register ({filteredMethods.length})
            </h2>
            <p className="card-subtitle">
              Real adapter metadata returned by <code>GET /api/v1/methods</code> — no fabricated tool capabilities
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
            <select
              aria-label="Filter by validation status"
              className="select"
              style={{ width: "auto", padding: "0.34rem 0.6rem", fontSize: "0.78rem" }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="validated">Validated</option>
              <option value="lab_validated">Lab Validated</option>
              <option value="unvalidated">Unvalidated</option>
              <option value="blocked">Blocked</option>
            </select>
            {selectedStudio !== "all" && (
              <button type="button" className="btn btn-sm" onClick={() => setSelectedStudio("all")}>
                Show All Studios
              </button>
            )}
          </div>
        </div>

        {filteredMethods.length === 0 ? (
          <EmptyState
            title="No forensic methods match the current filter"
            description="Reset the studio or status filter, or verify that the ForensicNexus API is online."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Method ID</th>
                  <th>Engine &amp; Version</th>
                  <th>Supported Formats</th>
                  <th>Validation Status</th>
                  <th>Known Limitations</th>
                </tr>
              </thead>
              <tbody>
                {filteredMethods.map((m) => (
                  <tr key={m.method_id}>
                    <td>
                      <div className="mono" style={{ fontWeight: 600, color: "var(--text)" }}>
                        {m.method_id}
                      </div>
                      <div className="mono" style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>
                        v{m.method_version}
                      </div>
                    </td>
                    <td>
                      <div>{m.tool_name}</div>
                      <div className="mono" style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                        {m.tool_version}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap" }}>
                        {m.supported_formats.map((fmt) => (
                          <span key={fmt} className="badge badge-readonly">
                            {fmt}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <StatusBadge tone={mapStatusToTone(m.validation_status)}>{m.validation_status}</StatusBadge>
                    </td>
                    <td style={{ color: "var(--text-secondary)", maxWidth: "340px", fontSize: "0.78rem" }}>
                      {m.limitations}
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
