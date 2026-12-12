import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { TrustExplorer } from "@/components/TrustExplorer";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Trust Centre & Validation Register",
  description:
    "Generated validation snapshot for ForensicNexus: 24 release gates and 6 product requirements with tested commits, evidence sources, CI runs, limitations and open blockers.",
  alternates: { canonical: "/trust" },
};

export default function TrustPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Trust Centre", path: "/trust" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Trust Centre" }]} />
          <p className="eyebrow">EVIDENCE-BASED TRANSPARENCY</p>
          <h1 className="page-title">ForensicNexus Trust Centre</h1>
          <p className="lead" style={{ maxWidth: "70ch" }}>
            Every row below is generated at build time from the canonical validation registers in the repository
            (<code>scripts/website/generate_validation_snapshot.py</code>). Controls with missing evidence fail closed
            and display as unavailable. No compliance badges or certifications are shown.
          </p>

          <TrustExplorer />

          <div className="cta-row">
            <a
              href={`${SITE.repoUrl}/blob/main/docs/validation/validation-register.json`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              Inspect validation-register.json
            </a>
            <Link href="/security" className="btn btn-secondary">Security Architecture</Link>
            <Link href="/roadmap" className="btn btn-secondary">Open Blockers &amp; Roadmap</Link>
          </div>
        </div>
      </section>
    </>
  );
}
