import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { buildAuthorSchema, buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "About ForensicNexus & Maintainer",
  description:
    "About ForensicNexus, its Evidence Before Intelligence engineering philosophy, and creator/maintainer Anand Binu Arjun.",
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
          <p className="eyebrow">Project Identity &amp; Stewardship</p>
          <h1 className="page-title">About ForensicNexus</h1>
          <p className="lead">
            ForensicNexus was created to provide an open-source, auditable, evidence-first digital
            forensics platform where cryptographic integrity and investigator judgement always come
            before automation or AI summaries.
          </p>

          <div className="grid-2">
            <div className="panel">
              <h3>Engineering Philosophy</h3>
              <p>
                <strong>{SITE.philosophy}</strong> Every finding, timeline event, and AI citation
                must trace back to an immutable, hash-verified artefact in an append-only chain of
                custody. Unvalidated or blocked capabilities are disclosed openly rather than hidden.
              </p>
            </div>
            <div className="panel">
              <h3>Creator, Lead Developer &amp; Maintainer</h3>
              <p style={{ marginBottom: "0.75rem" }}>
                <strong>{SITE.author.name}</strong>
              </p>
              <ul style={{ paddingLeft: "1.1rem", margin: 0, color: "var(--nexus-text-secondary)" }}>
                <li>
                  Website:{" "}
                  <a href={SITE.author.website} target="_blank" rel="noopener noreferrer">
                    {SITE.author.website}
                  </a>
                </li>
                <li>
                  Email: <a href={`mailto:${SITE.author.email}`}>{SITE.author.email}</a>
                </li>
                <li>
                  GitHub:{" "}
                  <a href={SITE.author.github} target="_blank" rel="noopener noreferrer">
                    {SITE.author.github}
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
