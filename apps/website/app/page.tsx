import Link from "next/link";
import { FinalCTA, WorkflowDiagram } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { ProductShowcase } from "@/components/ProductShowcase";
import { UseCaseTabs } from "@/components/UseCaseTabs";
import { getReleasesManifest } from "@/lib/releases";
import { buildSoftwareApplicationSchema, buildSoftwareSourceCodeSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

const EVIDENCE_POINTS = [
  {
    num: "01",
    title: "Streaming SHA-256 Verification",
    body: "Large evidence files are hashed incrementally at O(1) memory overhead on intake and re-verified before every forensic adapter run.",
  },
  {
    num: "02",
    title: "Read-Only Evidence Preservation",
    body: "Original artefacts are never mounted writable in workers. Enterprise deployments support S3-compatible Object Lock (WORM) retention and legal holds.",
  },
  {
    num: "03",
    title: "Cryptographic Chain of Custody",
    body: "Every ingestion, hash check, analysis job, and report export is appended to a tamper-evident ledger signed with Ed25519 keys.",
  },
];

const FORENSIC_CAPABILITIES = [
  { category: "Evidence Verification & Custody", status: "Supported", badge: "badge-supported", detail: "Streaming SHA-256, append-only Ed25519 custody ledger, and offline CLI verification." },
  { category: "Windows Artefact Analysis", status: "Supported (Lab)", badge: "badge-supported", detail: "Event logs, process execution records, and host artefacts validated in synthetic Case 01." },
  { category: "Disk & File System Forensics", status: "Requires External Engine", badge: "badge-info", detail: "Isolated Sleuth Kit / Plaso adapter architecture; verified in synthetic Case 02." },
  { category: "Network & Email Forensics", status: "Supported (Lab)", badge: "badge-supported", detail: "PCAP/flow indicator extraction and email header analysis validated in synthetic Case 04." },
  { category: "Cloud Investigations", status: "Supported (Lab)", badge: "badge-supported", detail: "CloudTrail / IAM action correlation validated in synthetic Case 05." },
  { category: "Browser Forensics", status: "Experimental", badge: "badge-experimental", detail: "SQLite history/download parsers available for lab evaluation; expanded validation planned." },
  { category: "Static Malware Analysis", status: "Experimental", badge: "badge-experimental", detail: "YARA/static metadata extraction inside `--network none` workers; no dynamic detonation." },
  { category: "Memory Forensics (Volatility 3)", status: "Validation Pending", badge: "badge-pending", detail: "Adapter scaffolded; blocked pending authorised NIST CFReDS / Digital Corpora RAM images." },
];

export default function HomePage() {
  const releases = getReleasesManifest();

  return (
    <>
      <JsonLd data={buildSoftwareApplicationSchema()} />
      <JsonLd data={buildSoftwareSourceCodeSchema()} />

      {/* 1. Centred Editorial Hero */}
      <section className="section centered" style={{ paddingBottom: "3.5rem" }}>
        <div className="container">
          <p className="eyebrow">THE OPEN-SOURCE DFIR PLATFORM</p>
          <h1 className="hero-title">
            Digital investigations.
            <br />
            Built on evidence.
          </h1>
          <p className="lead">
            Preserve digital evidence, reconstruct incidents and produce independently verifiable
            forensic reports in one open-source investigation platform.
          </p>

          <div className="cta-row" style={{ marginBottom: "1.5rem" }}>
            <Link href="/download" className="btn btn-primary">
              Download ForensicNexus
            </Link>
            <Link href="/demo" className="btn btn-secondary">
              Try Guided Demo
            </Link>
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              View on GitHub
            </a>
          </div>

          <p className="mono" style={{ fontSize: "0.82rem", color: "var(--text-muted)", margin: "0 0 3rem 0" }}>
            Free &amp; Open-Source · Apache-2.0 · {SITE.version} (Pre-Release Alpha — Not Production-Ready) · Windows x64 Installer &amp; Linux/macOS Source
          </p>

          <figure className="screenshot-showcase" style={{ margin: 0, textAlign: "left" }}>
            <div className="screenshot-chrome">
              <span className="chrome-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span>ForensicNexus — NEXUS Evidence Intelligence Studio</span>
              <span>Genuine Application Capture</span>
            </div>
            <img
              src="/screenshots/02-dashboard.png"
              alt="ForensicNexus Command Centre showing active investigations, custody status, and runtime health"
              width={1440}
              height={900}
            />
          </figure>
        </div>
      </section>

      {/* 2. Genuine Product Credibility Strip */}
      <section className="section-white" style={{ borderBottom: "1px solid var(--border)" }}>
        <div className="container">
          <div className="credibility-strip" aria-label="Verified project credentials">
            <div className="cred-item">
              <span className="cred-label">Licence</span>
              <span className="cred-value">Apache-2.0</span>
            </div>
            <div className="cred-item">
              <span className="cred-label">Classification</span>
              <span className="cred-value">v0.1.0-alpha</span>
            </div>
            <div className="cred-item">
              <span className="cred-label">Platforms</span>
              <span className="cred-value">Windows · Linux · macOS</span>
            </div>
            <div className="cred-item">
              <span className="cred-label">Automated Tests</span>
              <span className="cred-value">108 Passing · 5 CI Suites</span>
            </div>
            <div className="cred-item">
              <span className="cred-label">Release Supply Chain</span>
              <span className="cred-value">SHA-256 · Sigstore · SLSA</span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Interactive Product Showcase */}
      <section className="section">
        <div className="container">
          <div style={{ maxWidth: "68ch", marginBottom: "2.25rem" }}>
            <p className="eyebrow">NEXUS STUDIO TOUR</p>
            <h2 className="section-title">Inspect every stage of the investigation interface.</h2>
            <p className="lead" style={{ marginBottom: 0 }}>
              Switch between genuine captures of the running NEXUS Evidence Intelligence Studio
              captured against synthetic laboratory fixtures.
            </p>
          </div>
          <ProductShowcase />
        </div>
      </section>

      {/* 4. 01 / EVIDENCE MANAGEMENT (Soft Sage) */}
      <section className="section section-sage">
        <div className="container">
          <div className="grid-2" style={{ alignItems: "center" }}>
            <div>
              <p className="eyebrow">01 / EVIDENCE MANAGEMENT</p>
              <h2 className="section-title">Trust begins with the original evidence.</h2>
              <p className="lead">
                ForensicNexus treats every ingested file as hostile, untrusted data—verifying
                cryptographic digests at intake and preserving originals read-only.
              </p>

              <div>
                {EVIDENCE_POINTS.map((pt) => (
                  <div key={pt.num} className="editorial-rule-item">
                    <div style={{ display: "flex", gap: "0.85rem", alignItems: "baseline" }}>
                      <span className="mono" style={{ color: "var(--brand)", fontWeight: 700, fontSize: "0.84rem" }}>
                        {pt.num}
                      </span>
                      <div>
                        <h3 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.08rem", margin: "0 0 0.35rem 0" }}>
                          {pt.title}
                        </h3>
                        <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.94rem" }}>
                          {pt.body}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: "1.5rem" }}>
                <Link href="/features/evidence-management" className="btn btn-primary">
                  Explore Evidence Management →
                </Link>
              </div>
            </div>

            <figure className="screenshot-showcase" style={{ margin: 0 }}>
              <div className="screenshot-chrome">
                <span className="chrome-dots" aria-hidden="true">
                  <span /><span /><span />
                </span>
                <span>Cryptographic Chain-of-Custody Ledger</span>
                <span>Ed25519 Signed</span>
              </div>
              <img
                src="/screenshots/12-custody-ledger.png"
                alt="ForensicNexus Chain of Custody Ledger showing append-only SHA-256 and Ed25519 custody events"
                width={1440}
                height={900}
                loading="lazy"
              />
            </figure>
          </div>
        </div>
      </section>

      {/* 5. 02 / INVESTIGATION WORKSPACE */}
      <section className="section section-white">
        <div className="container">
          <div style={{ maxWidth: "70ch", marginBottom: "2.25rem" }}>
            <p className="eyebrow">02 / INVESTIGATION WORKSPACE</p>
            <h2 className="section-title">Every artefact. Every observation. One investigation.</h2>
            <p className="lead" style={{ marginBottom: 0 }}>
              Unite case management, Investigation Canvas, Evidence DNA provenance, Forensic
              Studios, and investigator findings inside a structured, keyboard-first workspace.
            </p>
          </div>

          <figure className="screenshot-showcase" style={{ margin: "0 0 1.75rem 0" }}>
            <div className="screenshot-chrome">
              <span className="chrome-dots" aria-hidden="true">
                <span /><span /><span />
              </span>
              <span>Investigation Canvas · Case Workspace</span>
              <span>Synthetic Lab Case</span>
            </div>
            <img
              src="/screenshots/03-case-workspace.png"
              alt="ForensicNexus Investigation Canvas displaying preserved artefacts, hashes, and examination controls"
              width={1440}
              height={900}
              loading="lazy"
            />
          </figure>

          <div className="grid-3">
            <div className="editorial-rule-item" style={{ borderBottom: 0 }}>
              <h3 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.05rem", margin: "0 0 0.35rem 0" }}>
                Persistent Evidence DNA
              </h3>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.92rem" }}>
                SHA-256 digests, acquisition timestamps, and read-only provenance stay visible alongside every artefact.
              </p>
            </div>
            <div className="editorial-rule-item" style={{ borderBottom: 0 }}>
              <h3 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.05rem", margin: "0 0 0.35rem 0" }}>
                Isolated Forensic Studios
              </h3>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.92rem" }}>
                Run allowlisted parsers in network-isolated workers and inspect structured job runs without touching raw files.
              </p>
            </div>
            <div className="editorial-rule-item" style={{ borderBottom: 0 }}>
              <h3 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.05rem", margin: "0 0 0.35rem 0" }}>
                Human-Reviewed Findings
              </h3>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.92rem" }}>
                Investigators author, verify, and approve every finding before it enters a signed forensic report.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. 03 / INVESTIGATION INTELLIGENCE */}
      <section className="section">
        <div className="container">
          <div style={{ maxWidth: "70ch", marginBottom: "2.25rem" }}>
            <p className="eyebrow">03 / INVESTIGATION INTELLIGENCE</p>
            <h2 className="section-title">Connect the events. Understand the incident.</h2>
            <p className="lead" style={{ marginBottom: 0 }}>
              Reconstruct chronological timelines and inspect evidence-backed entity relationships
              without losing sight of the underlying source timestamps and artefacts.
            </p>
          </div>

          <div className="grid-2">
            <div>
              <figure className="screenshot-showcase" style={{ margin: "0 0 1rem 0" }}>
                <div className="screenshot-chrome">
                  <span>Timeline Reconstruction</span>
                  <span>Authorised Synthetic Lab Data</span>
                </div>
                <img
                  src="/screenshots/05-investigation-timeline.png"
                  alt="ForensicNexus chronological investigation timeline"
                  width={1440}
                  height={900}
                  loading="lazy"
                />
              </figure>
              <h3 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.15rem", margin: "0 0 0.35rem 0" }}>
                Source-Anchored Timelines
              </h3>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.94rem" }}>
                Correlate endpoint, network, and cloud events in UTC order while preserving direct
                links to the originating artefact record.
              </p>
            </div>

            <div>
              <figure className="screenshot-showcase" style={{ margin: "0 0 1rem 0" }}>
                <div className="screenshot-chrome">
                  <span>Entity &amp; Relationship Graph</span>
                  <span>Authorised Synthetic Lab Data</span>
                </div>
                <img
                  src="/screenshots/07-entity-graph.png"
                  alt="ForensicNexus interactive entity and relationship graph"
                  width={1440}
                  height={900}
                  loading="lazy"
                />
              </figure>
              <h3 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.15rem", margin: "0 0 0.35rem 0" }}>
                Evidence-Backed Entity Graphs
              </h3>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.94rem" }}>
                Map relationships across processes, accounts, hosts, and IP addresses to test
                investigator hypotheses against preserved evidence.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. 04 / AI-ASSISTED INVESTIGATION (Dark Technical Section) */}
      <section className="section section-dark">
        <div className="container">
          <div className="grid-2" style={{ alignItems: "center" }}>
            <div>
              <p className="eyebrow">04 / AI-ASSISTED INVESTIGATION</p>
              <h2 className="section-title" style={{ color: "var(--text-on-dark)" }}>
                Intelligence that answers to evidence.
              </h2>
              <p className="lead">
                NEXUS Copilot is local-first (<span className="mono">CLOUD_AI_ENABLED=false</span>{" "}
                by default), case-scoped, citation-bound, and strictly read-only. It never writes
                evidence, executes commands, or approves findings.
              </p>

              <div className="editorial-box-dark" style={{ marginBottom: "1.5rem" }}>
                <p className="eyebrow" style={{ marginBottom: "0.45rem" }}>Current Validation Scope</p>
                <p style={{ margin: 0, color: "var(--text-on-dark-secondary)", fontSize: "0.92rem" }}>
                  4-scenario live Ollama (<span className="mono">qwen2.5:3b</span>) grounding,
                  abstention, and prompt-injection smoke test passed in CI. Full 100-scenario
                  benchmark evaluation and production AI enablement remain pending independent
                  review.
                </p>
              </div>

              <div className="cta-row">
                <a
                  href={`${SITE.repoUrl}/blob/main/AI_GOVERNANCE.md`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                >
                  Read AI Governance Policy
                </a>
                <Link href="/trust" className="btn btn-secondary">
                  View AI Validation Status
                </Link>
              </div>
            </div>

            <figure className="screenshot-showcase" style={{ margin: 0 }}>
              <div className="screenshot-chrome">
                <span className="chrome-dots" aria-hidden="true">
                  <span /><span /><span />
                </span>
                <span>NEXUS Copilot · Local-First Read-Only Mode</span>
                <span>Zero Write Authority</span>
              </div>
              <img
                src="/screenshots/08-ai-assistant.png"
                alt="ForensicNexus local-first AI assistant displaying artefact citations and abstention controls"
                width={1440}
                height={900}
                loading="lazy"
              />
            </figure>
          </div>
        </div>
      </section>

      {/* 8. Forensic Capabilities Matrix */}
      <section className="section section-white">
        <div className="container">
          <div style={{ maxWidth: "70ch", marginBottom: "2.25rem" }}>
            <p className="eyebrow">FORENSIC CAPABILITIES</p>
            <h2 className="section-title">Factual maturity across every DFIR discipline.</h2>
            <p className="lead" style={{ marginBottom: 0 }}>
              Every forensic capability is explicitly classified as Supported, Experimental,
              Requires External Engine, or Validation Pending—never overstated as production-ready.
            </p>
          </div>

          <div className="grid-4">
            {FORENSIC_CAPABILITIES.map((cap) => (
              <div key={cap.category} className="editorial-box">
                <div style={{ marginBottom: "0.65rem" }}>
                  <span className={`badge ${cap.badge}`}>{cap.status}</span>
                </div>
                <h3 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.02rem", margin: "0 0 0.45rem 0" }}>
                  {cap.category}
                </h3>
                <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.88rem" }}>
                  {cap.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. 5-Stage Investigation Workflow */}
      <section className="section">
        <div className="container">
          <div style={{ maxWidth: "70ch", marginBottom: "2.25rem" }}>
            <p className="eyebrow">INVESTIGATION WORKFLOW</p>
            <h2 className="section-title">{SITE.tagline}</h2>
            <p className="lead" style={{ marginBottom: 0 }}>
              Five structured stages connect raw artefact intake to independently verifiable
              conclusions.
            </p>
          </div>
          <WorkflowDiagram />
        </div>
      </section>

      {/* 10. Signed Reporting Section */}
      <section className="section section-white">
        <div className="container">
          <div className="grid-2" style={{ alignItems: "center" }}>
            <div>
              <p className="eyebrow">SIGNED FORENSIC REPORTING</p>
              <h2 className="section-title">Conclusions others can verify.</h2>
              <p className="lead">
                Export investigator-reviewed findings in <strong>PDF, DOCX, JSON, HTML, and Markdown</strong>{" "}
                bound to artefact SHA-256 digests and Ed25519 signatures verifiable offline via{" "}
                <span className="mono">tools/verify_report.py</span>.
              </p>
              <div className="callout" style={{ marginBottom: "1.5rem" }}>
                <strong>Scope Notice:</strong> Cryptographic signatures verify report integrity and
                provenance after export; they do not by themselves establish legal admissibility or
                forensic laboratory accreditation.
              </div>
              <Link href="/features/reporting" className="btn btn-primary">
                Inspect Signed Reporting →
              </Link>
            </div>

            <figure className="screenshot-showcase" style={{ margin: 0 }}>
              <div className="screenshot-chrome">
                <span>Findings &amp; Signed Report Exports</span>
                <span>5 Formats · Ed25519</span>
              </div>
              <img
                src="/screenshots/06-findings-reports.png"
                alt="ForensicNexus Findings and Signed Report Exports interface"
                width={1440}
                height={900}
                loading="lazy"
              />
            </figure>
          </div>
        </div>
      </section>

      {/* 11. Interactive Solutions Section */}
      <section id="solutions" className="section">
        <div className="container">
          <div style={{ maxWidth: "70ch", marginBottom: "2.25rem" }}>
            <p className="eyebrow">SOLUTIONS BY ROLE</p>
            <h2 className="section-title">Built for real forensic workflows and honest limits.</h2>
            <p className="lead" style={{ marginBottom: 0 }}>
              Select a role to inspect the problem ForensicNexus addresses, supported workflows, and
              current limitations.
            </p>
          </div>
          <UseCaseTabs />
        </div>
      </section>

      {/* 12. Security & Trust + Open-Source */}
      <section className="section section-white">
        <div className="container">
          <div className="grid-2">
            <div>
              <p className="eyebrow">SECURITY &amp; TRUST</p>
              <h2 className="section-title">Evidence integrity is not optional.</h2>
              <p className="lead">
                Multi-tenant PostgreSQL <span className="mono">FORCE ROW LEVEL SECURITY</span>,
                network-isolated workers, hostile-data sanitisation, CycloneDX SBOMs, and Sigstore
                release verification are enforced in CI.
              </p>
              <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
                Enterprise server deployments provide PostgreSQL RLS and S3 Object Lock WORM; local
                workstation mode is explicitly classified as a single-user profile without WORM or
                multi-tenant RLS equivalence.
              </p>
              <div className="cta-row">
                <Link href="/trust" className="btn btn-primary">
                  Open Trust Centre
                </Link>
                <Link href="/security" className="btn btn-secondary">
                  Security Architecture
                </Link>
              </div>
            </div>

            <div className="editorial-box-dark" style={{ color: "var(--text-on-dark)" }}>
              <p className="eyebrow" style={{ color: "var(--evidence-mint)" }}>
                OPEN SOURCE · APACHE-2.0
              </p>
              <h3 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.5rem", margin: "0 0 0.75rem 0" }}>
                Your evidence. Your infrastructure.
              </h3>
              <p style={{ color: "var(--text-on-dark-secondary)", marginBottom: "1.25rem" }}>
                Inspect every line of Python, TypeScript, Rust, and SQL. Self-host in private cloud
                or air-gapped environments with zero proprietary lock-in.
              </p>
              <pre className="code-block" style={{ marginBottom: "1.25rem" }}>{`Repository : AnandBinuArjun/FORENSIC-NEXUS
Licence    : Apache-2.0
Languages  : Python · TypeScript · Rust · SQL
Maintainer : Anand Binu Arjun (abarjun.online)`}</pre>
              <div className="cta-row">
                <a
                  href={SITE.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                >
                  View Source Code
                </a>
                <Link href="/docs" className="btn btn-secondary">
                  Read Deployment Guide
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 13. Final Download CTA */}
      <FinalCTA
        publishedReleaseCount={releases.published_release_count}
        latestRelease={releases.latest_release}
      />
    </>
  );
}
