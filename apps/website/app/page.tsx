import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { getReleasesManifest } from "@/lib/releases";
import { buildSoftwareApplicationSchema, buildSoftwareSourceCodeSchema } from "@/lib/schema";
import { SCREENSHOT_GALLERY, SITE } from "@/lib/site";

const WORKFLOW_STAGES = [
  {
    step: "01",
    title: "Acquire",
    detail: "Ingest host, cloud, log, and archive artefacts with streaming SHA-256 digests and strict hostile-file sanitisation.",
  },
  {
    step: "02",
    title: "Preserve",
    detail: "Store originals read-only with S3 Object Lock (WORM) support in enterprise mode and append-only custody entries.",
  },
  {
    step: "03",
    title: "Analyse",
    detail: "Execute isolated forensic adapters (`--network none`, no shell interpolation, read-only evidence mounts).",
  },
  {
    step: "04",
    title: "Reconstruct",
    detail: "Correlate chronological timelines, entity relationships, and investigator findings with full artefact provenance.",
  },
  {
    step: "05",
    title: "Prove",
    detail: "Export five Ed25519-signed report formats (JSON, HTML, Markdown, CSV, PDF) independently verifiable via CLI.",
  },
];

const EDITIONS = [
  {
    name: "ForensicNexus Desktop",
    badge: "Alpha · Tauri 2 + Rust",
    badgeClass: "badge-alpha",
    summary:
      "Native desktop shell supporting Remote Enterprise Client mode and a managed local Python FastAPI workstation runtime.",
    href: "/desktop",
  },
  {
    name: "ForensicNexus Web",
    badge: "Implemented · Next.js",
    badgeClass: "badge-verified",
    summary:
      "Browser-based NEXUS Evidence Intelligence Studio with dark/light/high-contrast themes, timeline, entity graph, and custody ledger.",
    href: "/features",
  },
  {
    name: "ForensicNexus Enterprise",
    badge: "Self-Hosted · PostgreSQL RLS",
    badgeClass: "badge-info",
    summary:
      "Multi-tenant deployment with PostgreSQL FORCE ROW LEVEL SECURITY, OIDC authentication, and S3-compatible Object Lock.",
    href: "/enterprise",
  },
  {
    name: "ForensicNexus CLI",
    badge: "Implemented · Python",
    badgeClass: "badge-verified",
    summary:
      "Independent verification utilities for signed reports (`verify_report.py`), releases (`verify_release.py`), and SBOMs.",
    href: "/download/verify",
  },
];

export default function HomePage() {
  const releases = getReleasesManifest();
  const featuredShots = SCREENSHOT_GALLERY.slice(0, 3);

  return (
    <>
      <JsonLd data={buildSoftwareApplicationSchema()} />
      <JsonLd data={buildSoftwareSourceCodeSchema()} />

      <section className="section">
        <div className="container">
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", marginBottom: "1.1rem" }}>
            <span className="badge badge-alpha">{SITE.maturityLabel}</span>
            <span className="badge badge-verified">Apache-2.0 Open Source</span>
            <span className="badge badge-info">Local-First AI · Cloud Disabled by Default</span>
          </div>

          <p className="eyebrow">{SITE.identity}</p>
          <h1 className="display-title">{SITE.tagline}</h1>
          <p className="lead">
            ForensicNexus is an open-source, evidence-first Digital Forensics &amp; Incident Response
            (DFIR) platform engineered for cryptographic chain of custody, tenant-isolated evidence
            preservation, reproducible forensic workflows, and citation-grounded local AI assistance.
          </p>

          <div className="cta-row" style={{ marginBottom: "2rem" }}>
            <Link href="/download" className="btn btn-primary">
              {releases.published_release_count > 0
                ? `Download ${releases.latest_release}`
                : "Download Status & Source Build"}
            </Link>
            <Link href="/trust" className="btn btn-secondary">
              Inspect Validation Evidence
            </Link>
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              View GitHub Repository
            </a>
          </div>

          <div className="notice-banner">
            <strong>Honest Maturity Disclosure:</strong> ForensicNexus is currently classified as{" "}
            <span className="mono">v0.1.0-alpha</span> (Not Production-Ready).{" "}
            {releases.status_note} Independent third-party forensic and security review remains
            pending.
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <p className="eyebrow">Genuine Application Captures</p>
          <h2 className="section-title">NEXUS — Evidence Intelligence Studio</h2>
          <p className="lead">
            Every screenshot on this site is captured directly from the running ForensicNexus
            application against synthetic laboratory cases—never fabricated mockups.
          </p>

          <div className="grid-3">
            {featuredShots.map((shot) => (
              <figure key={shot.file} className="screenshot-frame" style={{ margin: 0 }}>
                <img src={shot.file} alt={shot.title} loading="lazy" />
                <figcaption className="screenshot-caption">
                  <h3>{shot.title}</h3>
                  <p>{shot.caption}</p>
                </figcaption>
              </figure>
            ))}
          </div>

          <div style={{ marginTop: "1.35rem" }}>
            <Link href="/screenshots" className="btn btn-secondary">
              Explore All Genuine Screenshots
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <p className="eyebrow">Forensic Methodology</p>
          <h2 className="section-title">{SITE.philosophy}</h2>
          <p className="lead">
            Built around five deterministic investigation stages that preserve original evidence
            integrity from intake through signed report verification.
          </p>
          <div className="grid-3">
            {WORKFLOW_STAGES.map((stage) => (
              <div key={stage.step} className="panel">
                <p className="eyebrow" style={{ marginBottom: "0.35rem" }}>
                  Stage {stage.step}
                </p>
                <h3>{stage.title}</h3>
                <p>{stage.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <p className="eyebrow">Product Architecture</p>
          <h2 className="section-title">Four Integrated Editions, One Evidence Model</h2>
          <div className="grid-2" style={{ marginTop: "1.25rem" }}>
            {EDITIONS.map((ed) => (
              <div key={ed.name} className="panel">
                <div style={{ marginBottom: "0.65rem" }}>
                  <span className={`badge ${ed.badgeClass}`}>{ed.badge}</span>
                </div>
                <h3>{ed.name}</h3>
                <p style={{ marginBottom: "1rem" }}>{ed.summary}</p>
                <Link href={ed.href}>Learn more →</Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <p className="eyebrow">Verified Engineering Evidence</p>
          <h2 className="section-title">Reproducible Validation Snapshot</h2>
          <p className="lead">
            Metrics below reflect actual recorded automated tests and CI workflows in the repository.
            Unvalidated or blocked capabilities are disclosed openly in the{" "}
            <Link href="/trust">Trust &amp; Validation Centre</Link>.
          </p>

          <div className="grid-4">
            <div className="panel">
              <p className="eyebrow">Automated Tests</p>
              <div className="page-title mono" style={{ marginBottom: "0.25rem" }}>
                84+
              </div>
              <p>Passing backend, security, release &amp; desktop tests (2 Linux-only infra tests run in CI).</p>
            </div>
            <div className="panel">
              <p className="eyebrow">Signed Exports</p>
              <div className="page-title mono" style={{ marginBottom: "0.25rem" }}>
                5 Formats
              </div>
              <p>JSON, HTML, Markdown, CSV, and PDF reports bound to SHA-256 evidence digests &amp; Ed25519.</p>
            </div>
            <div className="panel">
              <p className="eyebrow">Published Releases</p>
              <div className="page-title mono" style={{ marginBottom: "0.25rem" }}>
                {releases.published_release_count}
              </div>
              <p>Strict policy: temporary CI artefacts are never published as permanent downloads.</p>
            </div>
            <div className="panel">
              <p className="eyebrow">AI Egress Default</p>
              <div className="page-title mono" style={{ marginBottom: "0.25rem" }}>
                Local-Only
              </div>
              <p>
                <span className="mono">CLOUD_AI_ENABLED=false</span> by default; zero write or approval permissions.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
