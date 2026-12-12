import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { estimateReadingMinutes, KB_ARTICLES } from "@/lib/knowledge-base/articles";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Knowledge Base & Engineering Articles",
  description:
    "Technical DFIR articles and engineering guides from ForensicNexus: evidence integrity, Ed25519 custody, PostgreSQL RLS, isolated workers, local AI grounding, and Sigstore release verification.",
  alternates: { canonical: "/knowledge-base" },
};

export default function KnowledgeBasePage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Knowledge Base", path: "/knowledge-base" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Knowledge Base" }]} />
          <p className="eyebrow">TECHNICAL PUBLICATIONS</p>
          <h1 className="page-title">Knowledge Base &amp; Engineering Notes</h1>
          <p className="lead" style={{ maxWidth: "68ch" }}>
            In-depth technical guides authored by {SITE.author.name}, derived directly from implemented
            source code and canonical specifications in the ForensicNexus repository.
          </p>

          <div className="grid-2" style={{ marginBottom: "2rem" }}>
            {KB_ARTICLES.map((art) => (
              <article key={art.slug} className="editorial-box" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.65rem" }}>
                    <span className="badge badge-info">{art.category}</span>
                    <span className="mono" style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                      {art.lastReviewed} · {estimateReadingMinutes(art)} min read
                    </span>
                  </div>
                  <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.18rem", margin: "0 0 0.5rem 0" }}>
                    <Link href={`/knowledge-base/${art.slug}`} style={{ color: "var(--text-primary)", textDecoration: "none" }}>
                      {art.title}
                    </Link>
                  </h2>
                  <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", margin: "0 0 1rem 0" }}>
                    {art.summary}
                  </p>
                </div>
                <Link href={`/knowledge-base/${art.slug}`} style={{ fontWeight: 600 }}>
                  Read Article →
                </Link>
              </article>
            ))}
          </div>

          <div className="cta-row">
            <Link href="/docs" className="btn btn-primary">Documentation Centre</Link>
            <Link href="/case-studies" className="btn btn-secondary">Laboratory Case Studies</Link>
          </div>
        </div>
      </section>
    </>
  );
}
