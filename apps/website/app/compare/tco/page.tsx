import type { Metadata } from "next";
import { ComparisonDisclaimer } from "@/components/comparison/ComparisonDisclaimer";
import { TcoCalculator } from "@/components/comparison/TcoCalculator";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "DFIR Total Cost of Ownership (TCO) Calculator",
  description:
    "Honest, self-service 3-year Total Cost of Ownership planner comparing open-source ForensicNexus infrastructure costs against your own commercial vendor quotes.",
  alternates: { canonical: "/compare/tco" },
};

export default function CompareTcoPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Compare", path: "/compare" },
          { name: "TCO Calculator", path: "/compare/tco" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Compare", href: "/compare" },
              { label: "TCO Calculator" },
            ]}
          />
          <p className="eyebrow">DEPLOYMENT ECONOMICS</p>
          <h1 className="page-title">Total Cost of Ownership (TCO) Calculator</h1>
          <p className="lead">
            Free and open-source licensing does not mean zero total cost of ownership. Budget
            transparently for compute, S3 Object Lock storage, training, and operations.
          </p>
          <div style={{ marginBottom: "2rem" }}>
            <TcoCalculator />
          </div>
          <ComparisonDisclaimer />
        </div>
      </section>
    </>
  );
}
