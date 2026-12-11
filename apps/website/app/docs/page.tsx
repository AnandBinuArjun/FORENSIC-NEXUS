import type { Metadata } from "next";
import Link from "next/link";
import { ChecksumCopy } from "@/components/ChecksumCopy";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Documentation Portal",
  description:
    "Canonical ForensicNexus technical documentation: quickstart, architecture, chain of custody, security controls, AI governance, and GitHub Wiki.",
  alternates: { canonical: "/docs" },
};

const SIDEBAR_LINKS = [
  { href: "#quickstart", label: "Quickstart & Source Setup" },
  { href: "#architecture", label: "System Architecture" },
  { href: "#custody", label: "Chain of Custody" },
  { href: "#security", label: "Security & Sandboxing" },
  { href: "#ai-governance", label: "AI Governance" },
  { href: "#canonical-specs", label: "Canonical Repository Docs" },
];

export default function DocsPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Documentation", path: "/docs" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Documentation" }]} />

          <div className="docs-layout">
            <aside aria-label="Documentation sections" className="editorial-box">
              <p className="eyebrow" style={{ marginBottom: "0.65rem" }}>Documentation</p>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.55rem", fontSize: "0.9rem" }}>
                {SIDEBAR_LINKS.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} style={{ color: "var(--text-primary)", fontWeight: 500 }}>
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
              <div style={{ marginTop: "1.25rem", paddingTop: "1rem", borderTop: "1px solid var(--border)" }}>
                <a href={SITE.wikiUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: "0.86rem", fontWeight: 600 }}>
                  Open GitHub Wiki →
                </a>
              </div>
            </aside>

            <article>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
                <span className="badge badge-alpha">Version: {SITE.version}</span>
                <span className="badge badge-info">Canonical Source: GitHub main</span>
              </div>
              <h1 className="page-title">ForensicNexus Documentation</h1>
              <p className="lead">
                Canonical engineering specifications live alongside source code in the repository so
                documentation never drifts from verified behaviour.
              </p>

              <section id="quickstart" style={{ marginBottom: "2.5rem" }}>
                <h2 className="section-title" style={{ fontSize: "1.55rem" }}>1. Quickstart &amp; Source Setup</h2>
                <ChecksumCopy
                  label="Clone, Verify Backend & Build Web Studio"
                  value={`git clone https://github.com/AnandBinuArjun/FORENSIC-NEXUS.git
cd FORENSIC-NEXUS
python -m pip install -r services/api/requirements.txt
python -m pytest -q`}
                />
              </section>

              <section id="architecture" style={{ marginBottom: "2.5rem" }}>
                <h2 className="section-title" style={{ fontSize: "1.55rem" }}>2. System Architecture</h2>
                <p style={{ color: "var(--text-secondary)" }}>
                  ForensicNexus separates the public website (`apps/website`), authenticated web
                  studio (`apps/web`), native desktop shell (`apps/desktop`), FastAPI backend
                  (`services/api`), isolated forensic worker (`services/worker`), and PostgreSQL
                  RLS migrations (`database/migrations`).
                </p>
              </section>

              <section id="custody" style={{ marginBottom: "2.5rem" }}>
                <h2 className="section-title" style={{ fontSize: "1.55rem" }}>3. Chain of Custody</h2>
                <p style={{ color: "var(--text-secondary)" }}>
                  Every evidence intake, verification, examination, and report export is logged to
                  an append-only custody table with SHA-256 digests and Ed25519 signatures.
                </p>
              </section>

              <section id="security" style={{ marginBottom: "2.5rem" }}>
                <h2 className="section-title" style={{ fontSize: "1.55rem" }}>4. Security &amp; Sandboxing</h2>
                <p style={{ color: "var(--text-secondary)" }}>
                  Workers mount original evidence read-only, execute with `--network none` and zero
                  shell interpolation, and reject archive traversal (`..`) and symlinks.
                </p>
              </section>

              <section id="ai-governance" style={{ marginBottom: "2.5rem" }}>
                <h2 className="section-title" style={{ fontSize: "1.55rem" }}>5. AI Governance</h2>
                <p style={{ color: "var(--text-secondary)" }}>
                  External cloud AI is disabled by default (`CLOUD_AI_ENABLED=false`). Local AI
                  enforces excerpt citation grounding and abstention when evidence is absent.
                </p>
              </section>

              <section id="canonical-specs">
                <h2 className="section-title" style={{ fontSize: "1.55rem" }}>6. Canonical Repository Specifications</h2>
                <div className="grid-2">
                  <a className="editorial-box" href={`${SITE.repoUrl}/blob/main/ARCHITECTURE.md`} target="_blank" rel="noopener noreferrer">
                    <strong>ARCHITECTURE.md</strong>
                    <p style={{ margin: "0.35rem 0 0 0", color: "var(--text-secondary)", fontSize: "0.88rem" }}>Full system architecture &amp; trust boundaries</p>
                  </a>
                  <a className="editorial-box" href={`${SITE.repoUrl}/blob/main/FORENSIC_METHODOLOGY.md`} target="_blank" rel="noopener noreferrer">
                    <strong>FORENSIC_METHODOLOGY.md</strong>
                    <p style={{ margin: "0.35rem 0 0 0", color: "var(--text-secondary)", fontSize: "0.88rem" }}>Evidence-first DFIR methodology &amp; limits</p>
                  </a>
                  <a className="editorial-box" href={`${SITE.repoUrl}/blob/main/CHAIN_OF_CUSTODY.md`} target="_blank" rel="noopener noreferrer">
                    <strong>CHAIN_OF_CUSTODY.md</strong>
                    <p style={{ margin: "0.35rem 0 0 0", color: "var(--text-secondary)", fontSize: "0.88rem" }}>Append-only ledger &amp; Ed25519 verification</p>
                  </a>
                  <a className="editorial-box" href={`${SITE.repoUrl}/blob/main/SECURITY.md`} target="_blank" rel="noopener noreferrer">
                    <strong>SECURITY.md</strong>
                    <p style={{ margin: "0.35rem 0 0 0", color: "var(--text-secondary)", fontSize: "0.88rem" }}>Security controls &amp; vulnerability disclosure</p>
                  </a>
                </div>
                <div style={{ marginTop: "1.5rem", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
                  <a href={`${SITE.repoUrl}/blob/main/README.md`} target="_blank" rel="noopener noreferrer">
                    Edit documentation on GitHub →
                  </a>
                  <Link href="/trust">Next: Trust Centre →</Link>
                </div>
              </section>
            </article>

            <aside className="docs-toc" aria-label="On this page">
              <p className="eyebrow" style={{ marginBottom: "0.6rem" }}>On This Page</p>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.45rem", fontSize: "0.84rem" }}>
                {SIDEBAR_LINKS.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} style={{ color: "var(--text-muted)" }}>{item.label}</a>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
