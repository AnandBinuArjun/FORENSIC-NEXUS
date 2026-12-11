import type { Metadata } from "next";
import Link from "next/link";
import { DocsSearch } from "@/components/documentation/DocsSearch";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { getDocSections, getPublishedDocs, OPENAPI_SUMMARY } from "@/lib/documentation/registry";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Documentation Centre — Guides, API Reference & Architecture",
  description:
    "Searchable, version-aware ForensicNexus documentation: installation, investigation guides, desktop architecture, PostgreSQL RLS deployment, OpenAPI reference, and contributor workflows.",
  alternates: { canonical: "/docs" },
};

const ROLE_PATHWAYS = [
  {
    role: "Digital Forensic Investigator",
    desc: "Verify downloads, preserve evidence with streaming SHA-256, trace custody trails, and sign reports.",
    href: "/docs/getting-started/first-investigation",
    cta: "Start First Investigation →",
  },
  {
    role: "Student & DFIR Researcher",
    desc: "Follow structured laboratory exercises using Apache-2.0 synthetic datasets and verifiable methods.",
    href: "/learn",
    cta: "Open Learning Academy →",
  },
  {
    role: "System Administrator",
    desc: "Deploy self-hosted PostgreSQL FORCE RLS, OIDC authentication, and S3 Object Lock WORM storage.",
    href: "/docs/deployment/enterprise",
    cta: "Enterprise Deployment →",
  },
  {
    role: "Software Developer",
    desc: "Explore the 27-endpoint FastAPI OpenAPI specification, Rust/Tauri IPC proxy, and local test suite.",
    href: "/docs/api",
    cta: "Interactive API Reference →",
  },
  {
    role: "Open-Source Contributor",
    desc: "Review AGENTS.md guardrails, run pytest and website checks, and submit verified pull requests.",
    href: "/docs/contributing/getting-started",
    cta: "Contribution Centre →",
  },
  {
    role: "Security & Tool Evaluator",
    desc: "Inspect the trust posture, security controls, validation register, and evidence-backed comparisons.",
    href: "/docs/security/architecture",
    cta: "Security Architecture →",
  },
];

export default function DocsHomePage() {
  const sections = getDocSections();
  const totalDocs = getPublishedDocs().length;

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

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
            <span className="badge badge-alpha">Version: {SITE.version}</span>
            <span className="badge badge-verified">{totalDocs} Published Guides</span>
            <span className="badge badge-info">{OPENAPI_SUMMARY.endpoint_count} OpenAPI Endpoints</span>
          </div>

          <h1 className="page-title" style={{ maxWidth: "24ch" }}>
            Everything you need to investigate, deploy and build with ForensicNexus.
          </h1>
          <p className="lead" style={{ maxWidth: "68ch", marginBottom: "1.75rem" }}>
            Every command, API endpoint, and security control documented here is verified directly against the{" "}
            <a href={SITE.repoUrl} target="_blank" rel="noopener noreferrer">
              FORENSIC-NEXUS
            </a>{" "}
            repository. Unsupported or unvalidated capabilities are explicitly labelled.
          </p>

          <div style={{ marginBottom: "2.5rem" }}>
            <DocsSearch />
          </div>

          {/* Quick entry strip */}
          <div className="grid-4" style={{ marginBottom: "3rem" }}>
            <Link href="/docs/getting-started/installation" className="editorial-box" style={{ textDecoration: "none" }}>
              <p className="eyebrow" style={{ marginBottom: "0.3rem" }}>Quickstart</p>
              <strong style={{ color: "var(--text-primary)" }}>Install &amp; Verify</strong>
              <p style={{ margin: "0.35rem 0 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
                Windows 11 alpha installer &amp; Linux/macOS source evaluation.
              </p>
            </Link>
            <Link href="/docs/api" className="editorial-box" style={{ textDecoration: "none" }}>
              <p className="eyebrow" style={{ marginBottom: "0.3rem" }}>Reference</p>
              <strong style={{ color: "var(--text-primary)" }}>OpenAPI Reference</strong>
              <p style={{ margin: "0.35rem 0 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
                All {OPENAPI_SUMMARY.endpoint_count} FastAPI endpoints generated from contracts/openapi.json.
              </p>
            </Link>
            <Link href="/learn" className="editorial-box" style={{ textDecoration: "none" }}>
              <p className="eyebrow" style={{ marginBottom: "0.3rem" }}>Academy</p>
              <strong style={{ color: "var(--text-primary)" }}>Learning Academy</strong>
              <p style={{ margin: "0.35rem 0 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
                Structured DFIR pathways and reproducible synthetic lab cases.
              </p>
            </Link>
            <Link href="/help" className="editorial-box" style={{ textDecoration: "none" }}>
              <p className="eyebrow" style={{ marginBottom: "0.3rem" }}>Support</p>
              <strong style={{ color: "var(--text-primary)" }}>Help &amp; Troubleshooting</strong>
              <p style={{ margin: "0.35rem 0 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
                Real error diagnostics, SmartScreen guidance, and sanitised logs.
              </p>
            </Link>
          </div>

          {/* Role-based pathways */}
          <div style={{ marginBottom: "3.25rem" }}>
            <p className="eyebrow">Choose Your Pathway</p>
            <h2 className="section-title">Documentation by Role</h2>
            <div className="grid-3">
              {ROLE_PATHWAYS.map((p) => (
                <div key={p.role} className="editorial-box" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div>
                    <h3 style={{ margin: "0 0 0.45rem 0", fontSize: "1.08rem" }}>{p.role}</h3>
                    <p style={{ margin: "0 0 1rem 0", fontSize: "0.9rem", color: "var(--text-secondary)", lineHeight: 1.55 }}>
                      {p.desc}
                    </p>
                  </div>
                  <Link href={p.href} style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                    {p.cta}
                  </Link>
                </div>
              ))}
            </div>
          </div>

          {/* Complete guide directory */}
          <div style={{ marginBottom: "3.25rem" }}>
            <p className="eyebrow">Complete Directory</p>
            <h2 className="section-title">All Published Guides ({totalDocs})</h2>
            <div className="grid-2">
              {sections.map((sec) => (
                <div key={sec.key} className="editorial-box">
                  <h3 style={{ margin: "0 0 0.75rem 0", fontSize: "1.08rem" }}>{sec.label}</h3>
                  <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.65rem" }}>
                    {sec.articles.map((art) => (
                      <li key={art.slug.join("/")} style={{ borderTop: "1px solid var(--border)", paddingTop: "0.55rem" }}>
                        <Link
                          href={`/docs/${art.slug.join("/")}`}
                          style={{ fontWeight: 600, color: "var(--text-primary)", display: "block" }}
                        >
                          {art.title}
                        </Link>
                        <p style={{ margin: "0.2rem 0 0 0", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                          {art.description}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Canonical Repository Specifications */}
          <div className="editorial-box" style={{ background: "var(--surface-soft)" }}>
            <p className="eyebrow" style={{ marginBottom: "0.35rem" }}>Canonical Source of Truth</p>
            <h2 className="section-title" style={{ fontSize: "1.45rem", marginBottom: "0.65rem" }}>
              Repository Governance &amp; Engineering Specifications
            </h2>
            <p style={{ color: "var(--text-secondary)", marginBottom: "1.1rem", maxWidth: "68ch" }}>
              Authoritative specifications live in the Git repository alongside code and automated tests so
              documentation never diverges from verified implementation.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
              {[
                "ARCHITECTURE.md",
                "FORENSIC_METHODOLOGY.md",
                "CHAIN_OF_CUSTODY.md",
                "SECURITY.md",
                "AI_GOVERNANCE.md",
                "EVIDENCE_SCHEMA.md",
                "AGENTS.md",
                "CONTRIBUTING.md",
              ].map((file) => (
                <a
                  key={file}
                  href={`${SITE.repoUrl}/blob/main/${file}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="badge badge-info"
                  style={{ textDecoration: "none", padding: "0.35rem 0.65rem" }}
                >
                  {file} ↗
                </a>
              ))}
              <a
                href={SITE.wikiUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="badge badge-verified"
                style={{ textDecoration: "none", padding: "0.35rem 0.65rem" }}
              >
                GitHub Wiki ↗
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
