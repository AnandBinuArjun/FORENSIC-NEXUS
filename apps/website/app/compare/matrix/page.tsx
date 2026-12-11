import type { Metadata } from "next";
import { ComparisonDisclaimer } from "@/components/comparison/ComparisonDisclaimer";
import { ComparisonMatrix } from "@/components/comparison/ComparisonMatrix";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Interactive Forensic Platform Comparison Matrix",
  description:
    "Compare 2 to 5 digital forensics platforms side by side across 12 capability categories with source citations, difference filters, shareable URLs, and CSV export.",
  alternates: { canonical: "/compare/matrix" },
};

export default function CompareMatrixPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Compare", path: "/compare" },
          { name: "Interactive Matrix", path: "/compare/matrix" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Compare", href: "/compare" },
              { label: "Interactive Matrix" },
            ]}
          />
          <p className="eyebrow">INTERACTIVE CAPABILITY MATRIX</p>
          <h1 className="page-title">Compare Digital Forensics Platforms Side by Side</h1>
          <p className="lead">
            Select between two and five platforms, filter by capability category or differences,
            inspect source references, print, or export a formula-sanitised CSV table.
          </p>

          <ComparisonMatrix />
          <div style={{ marginTop: "2rem" }}>
            <ComparisonDisclaimer />
          </div>
        </div>
      </section>
    </>
  );
}
