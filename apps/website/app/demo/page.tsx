import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { GuidedDemo } from "@/components/GuidedDemo";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Guided Product Demo — 8-Step Forensic Investigation Walkthrough",
  description:
    "Explore an 8-step read-only walkthrough of ForensicNexus using genuine NEXUS Studio captures on Apache-2.0 synthetic laboratory fixtures.",
  alternates: { canonical: "/demo" },
};

export default function DemoPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Guided Product Demo", path: "/demo" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Guided Product Demo" }]} />
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
            <span className="badge badge-info">Read-Only Static Walkthrough</span>
            <span className="badge badge-verified">Synthetic Lab Fixtures</span>
          </div>
          <h1 className="page-title">Guided Product Demo</h1>
          <p className="lead" style={{ maxWidth: "68ch", marginBottom: "1.75rem" }}>
            Walk through the complete evidence-first DFIR lifecycle — from case creation and SHA-256 preservation to
            Ed25519 custody ledgers, UTC timelines, and offline-verifiable signed reports.
          </p>
          <GuidedDemo />
        </div>
      </section>
    </>
  );
}
