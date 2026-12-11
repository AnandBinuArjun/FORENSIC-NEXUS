import type { Metadata } from "next";
import Link from "next/link";
import { CapabilityLegend } from "@/components/comparison/CapabilityLegend";
import { ComparisonDisclaimer } from "@/components/comparison/ComparisonDisclaimer";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Comparison Methodology & Evidence Rules",
  description:
    "How ForensicNexus researches and validates competitor comparisons: 9 capability statuses, 6 validation levels, pricing TCO rules, and inaccuracy reporting.",
  alternates: { canonical: "/compare/methodology" },
};

export default function CompareMethodologyPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Compare", path: "/compare" },
          { name: "Methodology", path: "/compare/methodology" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Compare", href: "/compare" },
              { label: "Methodology" },
            ]}
          />
          <p className="eyebrow">RESEARCH INTEGRITY &amp; EDITORIAL STANDARDS</p>
          <h1 className="page-title">Comparison Methodology</h1>
          <p className="lead">
            Every claim in the ForensicNexus Comparison Centre is backed by official product
            documentation, public repositories, or verifiable CI evidence—never marketing assumptions.
          </p>

          <CapabilityLegend />

          <div className="grid-2" style={{ marginBottom: "2rem" }}>
            <div className="editorial-box">
              <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.2rem", margin: "0 0 0.65rem 0" }}>
                1. Evidence Hierarchy &amp; UNKNOWN Rule
              </h2>
              <p style={{ color: "var(--text-secondary)", margin: 0 }}>
                We prioritise official product documentation, release notes, licensing terms, and
                public source repositories. When a vendor does not publicly document an internal
                architecture detail (such as database RLS or worker sandboxing), we record{" "}
                <span className="mono">UNKNOWN</span> rather than falsely marking it{" "}
                <span className="mono">NOT_SUPPORTED</span>.
              </p>
            </div>

            <div className="editorial-box">
              <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.2rem", margin: "0 0 0.65rem 0" }}>
                2. Honest ForensicNexus Self-Assessment
              </h2>
              <p style={{ color: "var(--text-secondary)", margin: 0 }}>
                ForensicNexus is evaluated against the same strict rubric. Planned features are
                never marked implemented; Volatility 3 (Case 03) is marked{" "}
                <span className="mono">IMPLEMENTED_UNVALIDATED</span>; and Windows installers are
                disclosed as unsigned alpha builds without claiming production readiness.
              </p>
            </div>

            <div className="editorial-box">
              <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.2rem", margin: "0 0 0.65rem 0" }}>
                3. Pricing &amp; Total Cost of Ownership (TCO)
              </h2>
              <p style={{ color: "var(--text-secondary)", margin: 0 }}>
                Commercial pricing is never guessed—we display &quot;Quote-based licensing (contact
                vendor)&quot; where public pricing is unavailable. Open-source software has zero
                licence fee, but organisations must still budget for infrastructure, storage,
                training, and operations.
              </p>
            </div>

            <div className="editorial-box">
              <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.2rem", margin: "0 0 0.65rem 0" }}>
                4. Six Validation Tiers
              </h2>
              <p style={{ color: "var(--text-secondary)", margin: 0 }}>
                Every assessment carries a separate validation status:{" "}
                <span className="mono">OFFICIAL_DOCUMENTATION</span>,{" "}
                <span className="mono">SOURCE_CODE_INSPECTED</span>,{" "}
                <span className="mono">CI_VALIDATED</span>,{" "}
                <span className="mono">LAB_VALIDATED</span>,{" "}
                <span className="mono">INDEPENDENTLY_VALIDATED</span>, or{" "}
                <span className="mono">NOT_VERIFIED</span>.
              </p>
            </div>
          </div>

          <div className="cta-row" style={{ marginBottom: "2rem" }}>
            <Link href="/compare/sources" className="btn btn-primary">Inspect Source Registry →</Link>
            <Link href="/compare/matrix" className="btn btn-secondary">Open Interactive Matrix</Link>
          </div>

          <ComparisonDisclaimer />
        </div>
      </section>
    </>
  );
}
