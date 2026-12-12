"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface DemoStep {
  step: number;
  title: string;
  stage: string;
  screenshot: string;
  alt: string;
  summary: string;
  fixtureNote: string;
  docHref: string;
}

const DEMO_STEPS: DemoStep[] = [
  {
    step: 1,
    title: "Create an Investigation Case",
    stage: "Acquire & Scope",
    screenshot: "/screenshots/02-dashboard.png",
    alt: "ForensicNexus Command Centre showing active investigation cases",
    summary: "Investigators open a tenant-scoped case with defined authorisation boundaries and role-based access control (Owner, Custodian, Examiner, Reviewer, Auditor).",
    fixtureNote: "Synthetic Fixture: Case 01 — Workstation Triage (Apache-2.0 lab dataset).",
    docHref: "/docs/user-guide/case-management",
  },
  {
    step: 2,
    title: "Inspect the Evidence Inventory",
    stage: "Acquire",
    screenshot: "/screenshots/03-case-workspace.png",
    alt: "ForensicNexus Case Workspace showing preserved evidence artefacts",
    summary: "Every ingested artefact is catalogued with original filename, byte size, acquisition source, and immutable vault reference.",
    fixtureNote: "Original evidence is never mounted writable inside forensic worker containers.",
    docHref: "/docs/user-guide/evidence-vault",
  },
  {
    step: 3,
    title: "Review Streaming SHA-256 Verification",
    stage: "Preserve",
    screenshot: "/screenshots/03-case-workspace.png",
    alt: "Evidence integrity SHA-256 verification status",
    summary: "Streaming 64 KiB chunk hashing computes SHA-256 at O(1) memory overhead (benchmarked at 1.01 MiB peak heap on 1 GiB files) and re-verifies before analysis.",
    fixtureNote: "Enterprise deployments enforce S3 Object Lock COMPLIANCE retention; Local Workstation mode uses read-only OS permissions.",
    docHref: "/docs/user-guide/evidence-vault",
  },
  {
    step: 4,
    title: "Inspect the Cryptographic Chain of Custody",
    stage: "Preserve & Prove",
    screenshot: "/screenshots/12-custody-ledger.png",
    alt: "Append-only Ed25519 Chain of Custody Ledger",
    summary: "Every intake, hash verification, examination, and report export appends a canonical JSON record chained to the previous event hash and signed with Ed25519.",
    fixtureNote: "Silent deletion or 1-byte mutation breaks hash-chain and Ed25519 verification immediately.",
    docHref: "/docs/user-guide/chain-of-custody",
  },
  {
    step: 5,
    title: "Explore the Investigation Timeline",
    stage: "Reconstruct",
    screenshot: "/screenshots/05-investigation-timeline.png",
    alt: "Chronological UTC Investigation Timeline",
    summary: "Normalises host, network, and cloud events onto a single UTC chronological timeline while preserving clickable provenance links back to source artefacts.",
    fixtureNote: "Powered by GET /api/v1/cases/{case_id}/events.",
    docHref: "/features/investigation-intelligence",
  },
  {
    step: 6,
    title: "Review Entity Relationships",
    stage: "Analyse",
    screenshot: "/screenshots/07-entity-graph.png",
    alt: "Entity & Relationship Graph linking processes, hosts, and files",
    summary: "Visualises evidence-backed links across processes, user accounts, hosts, IP addresses, and preserved files without fabricating unobserved edges.",
    fixtureNote: "Every graph edge traces back to a recorded case artefact.",
    docHref: "/features/investigation-intelligence",
  },
  {
    step: 7,
    title: "Inspect Grounded Local-First AI Observations",
    stage: "Assist (Read-Only)",
    screenshot: "/screenshots/08-ai-assistant.png",
    alt: "Local-First Grounded AI Assistant",
    summary: "Local Ollama inference (CLOUD_AI_ENABLED=false by default) cites preserved evidence excerpts and abstains with 0 claims when queried evidence is absent.",
    fixtureNote: "AI has zero write, execution, or finding-approval authority. Full 100-scenario evaluation remains pending.",
    docHref: "/docs/ai/local-models",
  },
  {
    step: 8,
    title: "Generate & Independently Verify Signed Reports",
    stage: "Report & Verify",
    screenshot: "/screenshots/06-findings-reports.png",
    alt: "Signed Forensic Report Studio across five export formats",
    summary: "Exports investigator-approved reports in JSON, Markdown, HTML, PDF, and DOCX bound to SHA-256 digests and Ed25519 signatures verifiable offline via tools/verify_report.py.",
    fixtureNote: "Digital signatures prove post-export integrity; they do not by themselves establish automatic legal admissibility.",
    docHref: "/docs/user-guide/reports",
  },
];

export function GuidedDemo() {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const current = DEMO_STEPS[index];

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [zoom]);

  function onTabKey(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "Home" || e.key === "End") {
      e.preventDefault();
      const next =
        e.key === "Home" ? 0 : e.key === "End" ? DEMO_STEPS.length - 1 : (index + (e.key === "ArrowRight" ? 1 : -1) + DEMO_STEPS.length) % DEMO_STEPS.length;
      setIndex(next);
      document.getElementById(`demo-tab-${next}`)?.focus();
    }
  }

  return (
    <div>
      <div className="callout callout-info" style={{ marginBottom: "1.5rem" }}>
        <strong>Read-only guided demonstration.</strong> Screenshots are genuine captures of the NEXUS Studio application
        running against synthetic Apache-2.0 laboratory fixtures. This public website performs no forensic analysis,
        accepts no uploads and simulates no backend transactions. The real, authenticated application is the desktop or
        self-hosted web studio.
      </div>

      {/* Progress bar & step pills */}
      <div style={{ marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
          <strong>Step {current.step} of {DEMO_STEPS.length} — {current.stage}</strong>
          <span>{Math.round(((index + 1) / DEMO_STEPS.length) * 100)}% complete</span>
        </div>
        <div style={{ height: "6px", background: "var(--border)", borderRadius: "999px", overflow: "hidden" }}>
          <div
            style={{
              width: `${((index + 1) / DEMO_STEPS.length) * 100}%`,
              height: "100%",
              background: "var(--brand-primary)",
              transition: "width 200ms ease",
            }}
          />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.85rem" }} role="tablist" aria-label="Demo steps" onKeyDown={onTabKey}>
          {DEMO_STEPS.map((s, i) => (
            <button
              key={s.step}
              id={`demo-tab-${i}`}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-controls="demo-panel"
              tabIndex={i === index ? 0 : -1}
              onClick={() => setIndex(i)}
              className={i === index ? "btn btn-primary" : "btn btn-secondary"}
              style={{ padding: "0.35rem 0.65rem", fontSize: "0.78rem", minHeight: "34px" }}
            >
              {s.step}. {s.stage}
            </button>
          ))}
        </div>
      </div>

      {/* Active step panel */}
      <div className="editorial-box" style={{ padding: "1.5rem" }} role="tabpanel" id="demo-panel" aria-labelledby={`demo-tab-${index}`}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", gap: "0.5rem", marginBottom: "0.65rem" }}>
          <h2 style={{ margin: 0, fontSize: "1.45rem" }}>{current.step}. {current.title}</h2>
          <Link href={current.docHref} style={{ fontSize: "0.88rem", fontWeight: 600 }}>
            Read Documentation →
          </Link>
        </div>
        <p style={{ color: "var(--text-secondary)", margin: "0 0 1rem 0", maxWidth: "74ch" }}>{current.summary}</p>
        <p className="mono" style={{ fontSize: "0.82rem", color: "var(--text-muted)", margin: "0 0 1.25rem 0" }}>
          {current.fixtureNote}
        </p>

        <figure className="screenshot-showcase" style={{ margin: "0 0 1.5rem 0" }}>
          <div className="screenshot-chrome">
            <span className="chrome-dots" aria-hidden="true"><span /><span /><span /></span>
            <span>NEXUS Studio — Step {current.step}: {current.title}</span>
            <span>Synthetic Lab Capture</span>
          </div>
          <img src={current.screenshot} alt={current.alt} width={1440} height={900} loading="lazy" style={{ cursor: "zoom-in" }} onClick={() => setZoom(true)} />
        </figure>
        <button type="button" className="btn btn-secondary" style={{ marginBottom: "1rem" }} onClick={() => setZoom(true)}>
          View full size
        </button>
        {zoom && (
          <div role="dialog" aria-modal="true" aria-label={`Full-size capture: ${current.title}`} onClick={() => setZoom(false)} style={{ position: "fixed", inset: 0, zIndex: 300, background: "rgba(16,24,40,0.85)", display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}>
            <button type="button" className="btn btn-primary" autoFocus onClick={() => setZoom(false)} style={{ position: "absolute", top: 16, right: 16 }}>
              Close (Esc)
            </button>
            <img src={current.screenshot} alt={current.alt} style={{ maxWidth: "100%", maxHeight: "100%", borderRadius: 8 }} />
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
            >
              ← Previous
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={index === DEMO_STEPS.length - 1}
              onClick={() => setIndex((i) => Math.min(DEMO_STEPS.length - 1, i + 1))}
            >
              Next Step →
            </button>
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIndex(0)}>
              Restart Demo
            </button>
            <Link href="/download" className="btn btn-primary">
              Download Alpha
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
