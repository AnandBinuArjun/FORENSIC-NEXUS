import type { Metadata } from "next";
import Link from "next/link";
import { ComparisonDisclaimer } from "@/components/comparison/ComparisonDisclaimer";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { PRODUCTS } from "@/lib/comparison/queries";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Commercial Forensic Suites Comparison",
  description:
    "Objective comparisons between ForensicNexus (v0.1.0-alpha) and commercial suites: Magnet AXIOM, Exterro FTK, EnCase Forensic, X-Ways, Cellebrite, Belkasoft X, and Oxygen.",
  alternates: { canonical: "/compare/commercial" },
};

export default function CompareCommercialPage() {
  const commercial = PRODUCTS.filter((p) => p.category === "commercial_suite");

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Compare", path: "/compare" },
          { name: "Commercial Platforms", path: "/compare/commercial" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Compare", href: "/compare" },
              { label: "Commercial Platforms" },
            ]}
          />
          <p className="eyebrow">COMMERCIAL FORENSIC SUITES</p>
          <h1 className="page-title">ForensicNexus vs Commercial DFIR Suites</h1>
          <p className="lead">
            Mature commercial suites provide decades of courtroom validation, mobile physical
            extraction, and vendor SLAs. ForensicNexus (currently{" "}
            <span className="mono">v0.1.0-alpha</span>) offers an auditable Apache-2.0 alternative
            focused on cryptographic custody, PostgreSQL RLS, and local-first AI.
          </p>

          <div className="grid-2" style={{ marginBottom: "2.25rem" }}>
            {commercial.map((prod) => (
              <article key={prod.id} className="editorial-box">
                <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", marginBottom: "0.6rem" }}>
                  <span className="badge badge-info">{prod.vendor}</span>
                  <span className="badge">{prod.pricing_model}</span>
                </div>
                <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.2rem", margin: "0 0 0.4rem 0" }}>
                  ForensicNexus vs {prod.name}
                </h2>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", margin: "0 0 0.9rem 0" }}>
                  {prod.primary_use_case}
                </p>
                {prod.compare_slug && (
                  <Link href={`/compare/${prod.compare_slug}`} style={{ fontWeight: 600 }}>
                    Read Side-by-Side Comparison →
                  </Link>
                )}
              </article>
            ))}
          </div>

          <ComparisonDisclaimer />
        </div>
      </section>
    </>
  );
}
