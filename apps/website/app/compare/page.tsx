import type { Metadata } from "next";
import Link from "next/link";
import { ComparisonDisclaimer } from "@/components/comparison/ComparisonDisclaimer";
import { UseCaseRecommender } from "@/components/comparison/UseCaseRecommender";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import {
  CAPABILITIES,
  getComparedProducts,
  getComplementaryProducts,
  getLatestVerificationDate,
  PRODUCTS,
  SOURCES,
} from "@/lib/comparison/queries";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Digital Forensics Platform Comparison Centre",
  description:
    "Transparent, evidence-backed comparisons between ForensicNexus and Autopsy, Magnet AXIOM, Exterro FTK, EnCase, X-Ways, Velociraptor, Volatility 3, Timesketch, and more.",
  alternates: { canonical: "/compare" },
};

export default function CompareLandingPage() {
  const compared = getComparedProducts().filter((p) => p.id !== "forensicnexus");
  const complementary = getComplementaryProducts();
  const verifiedDate = getLatestVerificationDate();

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Compare", path: "/compare" },
        ])}
      />

      <section className="section">
        <div className="container">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Compare" }]} />
          <p className="eyebrow">FORENSIC TECHNOLOGY INTELLIGENCE</p>
          <h1 className="page-title">Find the right forensic platform for your investigation.</h1>
          <p className="lead">
            Explore transparent, source-referenced comparisons between ForensicNexus (
            <span className="mono">{SITE.version}</span> — Alpha, Not Production-Ready) and
            established commercial and open-source digital forensics tools.
          </p>

          <div className="cta-row" style={{ marginBottom: "2.25rem" }}>
            <Link href="/compare/matrix" className="btn btn-primary">
              Compare Platforms (Interactive Matrix)
            </Link>
            <Link href="/compare/methodology" className="btn btn-secondary">
              Explore Our Methodology
            </Link>
            <Link href="/compare/sources" className="btn btn-secondary">
              Inspect All {SOURCES.length} Sources
            </Link>
            <Link href="/compare/tco" className="btn btn-secondary">
              TCO Calculator
            </Link>
            <Link href="/compare/benchmarks" className="btn btn-secondary">
              Benchmark Centre
            </Link>
            <Link href="/compare/interop" className="btn btn-secondary">
              Migration &amp; Interop
            </Link>
          </div>

          <div className="credibility-strip" style={{ borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)", marginBottom: "2.5rem" }}>
            <div className="cred-item">
              <span className="cred-label">ForensicNexus Release</span>
              <span className="cred-value">{SITE.version} (Alpha)</span>
            </div>
            <div className="cred-item">
              <span className="cred-label">Researched Tools</span>
              <span className="cred-value">{PRODUCTS.length} Products</span>
            </div>
            <div className="cred-item">
              <span className="cred-label">Evaluated Capabilities</span>
              <span className="cred-value">{CAPABILITIES.length} Criteria (12 Categories)</span>
            </div>
            <div className="cred-item">
              <span className="cred-label">Verified Sources</span>
              <span className="cred-value">{SOURCES.length} Official Docs</span>
            </div>
            <div className="cred-item">
              <span className="cred-label">Last Verified</span>
              <span className="cred-value">{verifiedDate}</span>
            </div>
          </div>

          <div style={{ marginBottom: "3rem" }}>
            <UseCaseRecommender />
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", gap: "1rem", marginBottom: "1.25rem" }}>
            <h2 className="section-title" style={{ margin: 0 }}>Featured Comparisons ({compared.length})</h2>
            <div className="cta-row">
              <Link href="/compare/open-source" className="btn btn-secondary">Open-Source Tools</Link>
              <Link href="/compare/commercial" className="btn btn-secondary">Commercial Suites</Link>
            </div>
          </div>

          <div className="grid-3" style={{ marginBottom: "3rem" }}>
            {compared.map((prod) => (
              <article key={prod.id} className="editorial-box">
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.6rem" }}>
                  <span className={`badge ${prod.category === "commercial_suite" ? "badge-info" : "badge-supported"}`}>
                    {prod.licence}
                  </span>
                  <span className="badge">{prod.relationship}</span>
                </div>
                <h3 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.15rem", margin: "0 0 0.4rem 0" }}>
                  ForensicNexus vs {prod.name}
                </h3>
                <p style={{ margin: "0 0 0.75rem 0", color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                  {prod.primary_use_case}
                </p>
                <p className="mono" style={{ margin: "0 0 0.9rem 0", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  Platforms: {prod.supported_platforms.join(", ")} · Verified {prod.verified_at}
                </p>
                {prod.compare_slug && (
                  <Link href={`/compare/${prod.compare_slug}`} style={{ fontWeight: 600 }}>
                    Read Full Comparison →
                  </Link>
                )}
              </article>
            ))}
          </div>

          <h2 className="section-title" style={{ fontSize: "1.6rem" }}>
            Complementary Engines &amp; Specialised DFIR Tools ({complementary.length})
          </h2>
          <p className="lead" style={{ marginBottom: "1.25rem" }}>
            These tools are not direct competitors to ForensicNexus; they are specialised engines
            and triage collectors designed to complement or integrate with an investigation platform.
          </p>
          <div className="grid-3" style={{ marginBottom: "2.5rem" }}>
            {complementary.map((tool) => (
              <div key={tool.id} className="editorial-box">
                <span className="badge badge-info" style={{ marginBottom: "0.55rem" }}>{tool.relationship}</span>
                <h3 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.08rem", margin: "0 0 0.35rem 0" }}>
                  {tool.name}
                </h3>
                <p style={{ margin: "0 0 0.55rem 0", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                  {tool.primary_use_case}
                </p>
                <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--brand)", fontWeight: 500 }}>
                  {tool.when_to_use_together}
                </p>
              </div>
            ))}
          </div>

          <ComparisonDisclaimer />
        </div>
      </section>
    </>
  );
}
