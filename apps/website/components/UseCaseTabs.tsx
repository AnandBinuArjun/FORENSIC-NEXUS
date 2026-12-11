"use client";

import Link from "next/link";
import { useState } from "react";

const USE_CASES = [
  {
    id: "dfir",
    label: "Digital Forensic Investigators",
    problem:
      "Maintaining unbroken cryptographic provenance across dozens of host, log, and archive artefacts without modifying original evidence.",
    capabilities:
      "Streaming SHA-256 intake, read-only evidence storage, append-only Ed25519 chain-of-custody ledger, and five signed report formats.",
    workflow:
      "Acquire evidence → Verify hashes → Run isolated adapters → Document observations → Export and verify Ed25519 report bundle.",
    limitations:
      "Volatility 3 external memory validation and independent forensic peer review remain pending; legal admissibility is never claimed automatically.",
    docHref: "/features/evidence-management",
  },
  {
    id: "ir",
    label: "Incident Response Teams",
    problem:
      "Reconstructing multi-host lateral movement and cloud IAM abuse rapidly while preserving defensible evidence for post-incident review.",
    capabilities:
      "Chronological timeline reconstruction, entity-relationship graphs, multi-tenant case isolation, and structured findings.",
    workflow:
      "Open incident case → Ingest endpoint & cloud logs → Correlate timeline & entity graph → Produce signed executive and technical reports.",
    limitations:
      "Full-scale live Linux staging disaster-recovery drills and AWS S3 production tests are still in progress.",
    docHref: "/features/investigation-intelligence",
  },
  {
    id: "soc",
    label: "SOC Analysts",
    problem:
      "Escalating high-priority alerts into structured investigations without losing artefact context or mixing tenant data.",
    capabilities:
      "Role-based access control (5 roles), PostgreSQL FORCE ROW LEVEL SECURITY, HTTP 404 non-member masking, and triage dashboards.",
    workflow:
      "Promote alert to case → Preserve raw logs with SHA-256 → Tag indicators in Investigation Canvas → Hand off to DFIR examiner.",
    limitations:
      "Direct SIEM auto-ingestion connectors are not yet built; intake currently operates via API, UI upload, or CLI.",
    docHref: "/enterprise",
  },
  {
    id: "seceng",
    label: "Security Engineers",
    problem:
      "Deploying self-hosted forensic tooling that satisfies strict air-gapped, supply-chain, and hostile-data containment rules.",
    capabilities:
      "Isolated workers (`--network none`), zero shell interpolation, fail-closed startup posture checks, CycloneDX SBOMs, and Sigstore verification.",
    workflow:
      "Verify release attestations → Deploy PostgreSQL + S3 Object Lock + OIDC → Validate runtime security posture endpoint.",
    limitations:
      "Container images and Windows desktop installers are currently pre-release alpha and unsigned by OS Authenticode certificates.",
    docHref: "/security",
  },
  {
    id: "research",
    label: "Academic Researchers",
    problem:
      "Evaluating local LLM citation grounding, abstention behaviour, and forensic adapter reproducibility on transparent datasets.",
    capabilities:
      "Local-first Ollama integration (`CLOUD_AI_ENABLED=false`), 100-scenario AI evaluation dataset, and open Apache-2.0 source code.",
    workflow:
      "Clone repository → Run synthetic lab cases or AI evaluation harness → Inspect machine-readable metrics and custody logs.",
    limitations:
      "Only the 4-scenario Ollama smoke test has executed live in CI; full 100-scenario evaluation awaits dedicated GPU/CPU runner allocation.",
    docHref: "/case-studies",
  },
  {
    id: "students",
    label: "Cybersecurity Students",
    problem:
      "Learning real digital forensics methodology—hashing, chain of custody, timeline analysis, and report writing—without proprietary licences.",
    capabilities:
      "Free Apache-2.0 codebase, documented synthetic laboratory cases (Cases 01, 02, 04, 05), and CLI verification tools.",
    workflow:
      "Run local laboratory stack → Walk through synthetic endpoint/disk/network/cloud cases → Verify signed reports offline.",
    limitations:
      "Local workstation mode uses a single-user profile and does not replicate multi-tenant PostgreSQL RLS or compliance-mode WORM storage.",
    docHref: "/docs",
  },
] as const;

export function UseCaseTabs() {
  const [selectedId, setSelectedId] = useState<string>(USE_CASES[0].id);
  const current = USE_CASES.find((u) => u.id === selectedId) ?? USE_CASES[0];

  return (
    <div>
      <div className="tab-list" role="tablist" aria-label="ForensicNexus solutions by role">
        {USE_CASES.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`usecase-tab-${item.id}`}
            aria-selected={item.id === current.id}
            aria-controls={`usecase-panel-${item.id}`}
            className="tab-btn"
            onClick={() => setSelectedId(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div
        id={`usecase-panel-${current.id}`}
        role="tabpanel"
        aria-labelledby={`usecase-tab-${current.id}`}
        className="editorial-box"
      >
        <div className="grid-2">
          <div>
            <p className="eyebrow" style={{ marginBottom: "0.4rem" }}>Investigation Challenge</p>
            <h3 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.35rem", margin: "0 0 0.75rem 0" }}>
              {current.label}
            </h3>
            <p style={{ color: "var(--text-secondary)", marginBottom: "1.25rem" }}>{current.problem}</p>

            <p className="eyebrow" style={{ marginBottom: "0.35rem" }}>Supported Workflow</p>
            <p style={{ color: "var(--text-primary)", fontWeight: 500, marginBottom: "1.25rem" }}>
              {current.workflow}
            </p>
            <Link href={current.docHref} className="btn btn-secondary">
              Explore Related Documentation →
            </Link>
          </div>

          <div>
            <div className="editorial-rule-item" style={{ borderTop: 0, paddingTop: 0 }}>
              <p className="eyebrow" style={{ marginBottom: "0.35rem" }}>Relevant Capabilities</p>
              <p style={{ margin: 0, color: "var(--text-secondary)" }}>{current.capabilities}</p>
            </div>
            <div className="editorial-rule-item">
              <p className="eyebrow" style={{ marginBottom: "0.35rem", color: "var(--status-warning-text)" }}>
                Current Limitations (Honest Scope)
              </p>
              <p style={{ margin: 0, color: "var(--text-secondary)" }}>{current.limitations}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
