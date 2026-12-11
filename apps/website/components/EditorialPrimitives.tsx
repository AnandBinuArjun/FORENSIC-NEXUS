import Link from "next/link";
import { SITE } from "@/lib/site";

export function Breadcrumbs({ items }: { items: Array<{ label: string; href?: string }> }) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      {items.map((item, idx) => (
        <span key={item.label} style={{ display: "inline-flex", gap: "0.45rem", alignItems: "center" }}>
          {idx > 0 && <span aria-hidden="true">/</span>}
          {item.href ? <Link href={item.href}>{item.label}</Link> : <span aria-current="page">{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export function WorkflowDiagram() {
  const stages = [
    {
      num: "01",
      title: "Acquire",
      desc: "Ingest host, log, cloud, and archive artefacts with streaming SHA-256 hashing and strict hostile-file checks.",
      href: "/features/evidence-management",
    },
    {
      num: "02",
      title: "Preserve",
      desc: "Store originals read-only with S3 Object Lock (WORM) support in enterprise mode and append-only custody logs.",
      href: "/features/evidence-management",
    },
    {
      num: "03",
      title: "Analyse",
      desc: "Execute isolated forensic adapters (`--network none`, no shell interpolation, read-only evidence mounts).",
      href: "/security",
    },
    {
      num: "04",
      title: "Reconstruct",
      desc: "Correlate chronological timelines, entity relationships, and investigator hypotheses backed by source artefacts.",
      href: "/features/investigation-intelligence",
    },
    {
      num: "05",
      title: "Prove",
      desc: "Generate investigator-reviewed reports in five Ed25519-signed formats verifiable independently via CLI.",
      href: "/features/reporting",
    },
  ];

  return (
    <div className="workflow-track">
      {stages.map((s) => (
        <div key={s.num} className="workflow-step">
          <p className="eyebrow" style={{ marginBottom: "0.4rem" }}>
            {s.num}
          </p>
          <h3 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.18rem", margin: "0 0 0.5rem 0" }}>
            {s.title}
          </h3>
          <p style={{ margin: "0 0 0.85rem 0", color: "var(--text-secondary)", fontSize: "0.91rem" }}>
            {s.desc}
          </p>
          <Link href={s.href} style={{ fontSize: "0.86rem", fontWeight: 600 }}>
            Specification →
          </Link>
        </div>
      ))}
    </div>
  );
}

export function FinalCTA({ publishedReleaseCount, latestRelease }: { publishedReleaseCount: number; latestRelease: string | null }) {
  return (
    <section className="section section-sage centered">
      <div className="container">
        <p className="eyebrow">Open-Source Digital Forensics</p>
        <h2 className="section-title">Start your next investigation.</h2>
        <p className="lead">
          Explore ForensicNexus releases, verified installation guides, and reproducible laboratory
          investigation workflows.
        </p>
        <div className="cta-row" style={{ marginBottom: "1rem" }}>
          <Link href="/download" className="btn btn-primary">
            {publishedReleaseCount > 0 && latestRelease ? `Get ForensicNexus ${latestRelease}` : "Get ForensicNexus"}
          </Link>
          <Link href="/docs" className="btn btn-secondary">
            View Documentation
          </Link>
        </div>
        <p className="mono" style={{ fontSize: "0.8rem", color: "var(--text-muted)", margin: 0 }}>
          {publishedReleaseCount > 0
            ? `Latest approved GitHub Release: ${latestRelease}`
            : `Current status: ${SITE.maturityLabel} · Source build available on GitHub; public installers await release approval.`}
        </p>
      </div>
    </section>
  );
}
