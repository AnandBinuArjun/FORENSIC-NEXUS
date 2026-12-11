import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { buildAuthorSchema, buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "About ForensicNexus & Maintainer",
  description:
    "About ForensicNexus, its Evidence Before Intelligence engineering philosophy, open-source commitment, and creator/lead developer Anand Binu Arjun.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ])}
      />
      <JsonLd data={{ "@context": "https://schema.org", ...buildAuthorSchema() }} />

      <section className="section">
        <div className="container">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About" }]} />
          <p className="eyebrow">PROJECT IDENTITY &amp; STEWARDSHIP</p>
          <h1 className="page-title">About ForensicNexus</h1>
          <p className="lead">
            ForensicNexus was created to give investigators, incident responders, security
            engineers, and researchers an open-source DFIR platform where cryptographic evidence
            integrity always comes before automation.
          </p>

          <div className="grid-2" style={{ marginBottom: "2.25rem" }}>
            <div>
              <div className="editorial-rule-item">
                <p className="eyebrow" style={{ marginBottom: "0.35rem" }}>Philosophy</p>
                <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.25rem", margin: "0 0 0.45rem 0" }}>
                  {SITE.philosophy}
                </h2>
                <p style={{ margin: 0, color: "var(--text-secondary)" }}>
                  Every finding, timeline event, and AI citation must trace back to an immutable,
                  SHA-256 verified artefact in an append-only chain of custody. Unvalidated or
                  blocked capabilities are disclosed openly rather than hidden.
                </p>
              </div>
              <div className="editorial-rule-item">
                <p className="eyebrow" style={{ marginBottom: "0.35rem" }}>Open-Source Commitment</p>
                <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.25rem", margin: "0 0 0.45rem 0" }}>
                  Free &amp; Apache-2.0 Licensed
                </h2>
                <p style={{ margin: 0, color: "var(--text-secondary)" }}>
                  ForensicNexus is developed in the open so organisations can inspect security
                  controls, self-host in air-gapped networks, and verify builds independently.
                </p>
              </div>
            </div>

            <div className="editorial-box">
              <p className="eyebrow" style={{ marginBottom: "0.45rem" }}>Creator &amp; Lead Developer</p>
              <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.45rem", margin: "0 0 0.35rem 0" }}>
                {SITE.author.name}
              </h2>
              <p style={{ color: "var(--text-secondary)", marginBottom: "1.25rem" }}>
                Creator, Lead Developer &amp; Maintainer of ForensicNexus.
              </p>
              <ul style={{ listStyle: "none", padding: 0, margin: "0 0 1.25rem 0", display: "grid", gap: "0.5rem" }}>
                <li>
                  <strong>Website:</strong>{" "}
                  <a href={SITE.author.website} target="_blank" rel="noopener noreferrer">
                    {SITE.author.website}
                  </a>
                </li>
                <li>
                  <strong>Email:</strong>{" "}
                  <a href={`mailto:${SITE.author.email}`}>{SITE.author.email}</a>
                </li>
                <li>
                  <strong>GitHub:</strong>{" "}
                  <a href={SITE.author.github} target="_blank" rel="noopener noreferrer">
                    {SITE.author.github}
                  </a>
                </li>
              </ul>
              <Link href="/trust" className="btn btn-secondary">
                Inspect Current Maturity &amp; Trust Centre →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
