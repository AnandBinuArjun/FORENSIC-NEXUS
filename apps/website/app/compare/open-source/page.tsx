import type { Metadata } from "next";
import Link from "next/link";
import { ComparisonDisclaimer } from "@/components/comparison/ComparisonDisclaimer";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { PRODUCTS } from "@/lib/comparison/queries";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Open-Source Digital Forensics Platforms Comparison",
  description:
    "Compare open-source DFIR tools: ForensicNexus, Autopsy, Velociraptor, Volatility 3, Timesketch, GRR Rapid Response, The Sleuth Kit, Plaso, and Dissect.",
  alternates: { canonical: "/compare/open-source" },
};

export default function CompareOpenSourcePage() {
  const oss = PRODUCTS.filter((p) => p.category !== "commercial_suite" && p.id !== "forensicnexus");

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Compare", path: "/compare" },
          { name: "Open-Source", path: "/compare/open-source" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Compare", href: "/compare" },
              { label: "Open-Source" },
            ]}
          />
          <p className="eyebrow">OPEN-SOURCE DFIR ECOSYSTEM</p>
          <h1 className="page-title">Open-Source Digital Forensics &amp; DFIR Alternatives</h1>
          <p className="lead">
            Open-source DFIR works best as a composable ecosystem. Understand where ForensicNexus
            overlaps with Autopsy or Timesketch, and where it complements Velociraptor, Volatility 3,
            The Sleuth Kit, and Plaso.
          </p>

          <div className="grid-2" style={{ marginBottom: "2.25rem" }}>
            {oss.map((prod) => (
              <article key={prod.id} className="editorial-box">
                <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", marginBottom: "0.6rem" }}>
                  <span className="badge badge-supported">{prod.licence}</span>
                  <span className="badge">{prod.relationship}</span>
                </div>
                <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.2rem", margin: "0 0 0.4rem 0" }}>
                  {prod.name}
                </h2>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", margin: "0 0 0.75rem 0" }}>
                  {prod.primary_use_case}
                </p>
                <p style={{ fontSize: "0.86rem", color: "var(--brand)", margin: "0 0 0.9rem 0" }}>
                  <strong>Using together:</strong> {prod.when_to_use_together}
                </p>
                {prod.compare_slug ? (
                  <Link href={`/compare/${prod.compare_slug}`} style={{ fontWeight: 600 }}>
                    ForensicNexus vs {prod.name} →
                  </Link>
                ) : (
                  <a href={prod.official_website} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600 }}>
                    Official Documentation →
                  </a>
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
