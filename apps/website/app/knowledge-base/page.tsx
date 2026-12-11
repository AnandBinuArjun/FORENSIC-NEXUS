import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Knowledge Base & Engineering Articles",
  description:
    "Technical DFIR articles and engineering guides from ForensicNexus: cryptographic chain of custody, PostgreSQL RLS, isolated workers, and local-first AI grounding.",
  alternates: { canonical: "/knowledge-base" },
};

const ARTICLES = [
  {
    category: "Chain of Custody",
    title: "Designing an Append-Only Ed25519 Custody Ledger for Digital Evidence",
    summary: "How ForensicNexus binds streaming SHA-256 intake hashes to signed report exports verifiable offline with zero server dependency.",
    readTime: "6 min read",
    date: "2026-12-11",
    href: `${SITE.repoUrl}/blob/main/CHAIN_OF_CUSTODY.md`,
  },
  {
    category: "Database Security",
    title: "Enforcing Multi-Tenant DFIR Isolation with PostgreSQL FORCE ROW LEVEL SECURITY",
    summary: "Why application-layer WHERE clauses fail under audit—and how FORCE RLS plus HTTP 404 masking prevents cross-tenant data leakage.",
    readTime: "5 min read",
    date: "2026-12-11",
    href: `${SITE.repoUrl}/blob/main/ARCHITECTURE.md`,
  },
  {
    category: "AI Governance",
    title: "Citation Grounding & Abstention Guardrails for Local DFIR LLMs",
    summary: "Lessons learned from live Ollama qwen2.5:3b testing: preventing hallucinated artefacts and enforcing CLOUD_AI_ENABLED=false.",
    readTime: "7 min read",
    date: "2026-12-11",
    href: `${SITE.repoUrl}/blob/main/AI_GOVERNANCE.md`,
  },
  {
    category: "Supply-Chain Security",
    title: "Build-Once Container Scanning, CycloneDX SBOMs & Sigstore Attestations",
    summary: "Eliminating scan-vs-publish drift in GitHub Actions with SHA-pinned workflows and fail-closed release verification.",
    readTime: "6 min read",
    date: "2026-12-11",
    href: `${SITE.repoUrl}/blob/main/docs/security/GITHUB_ACTIONS_SECURITY.md`,
  },
];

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
          <p className="lead">
            In-depth technical guides authored by {SITE.author.name}, linked directly to the
            canonical specifications in the ForensicNexus repository.
          </p>

          <div className="grid-2" style={{ marginBottom: "2rem" }}>
            {ARTICLES.map((art) => (
              <article key={art.title} className="editorial-box">
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.75rem", marginBottom: "0.65rem" }}>
                  <span className="badge badge-info">{art.category}</span>
                  <span className="mono" style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                    {art.date} · {art.readTime}
                  </span>
                </div>
                <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.18rem", margin: "0 0 0.5rem 0" }}>
                  {art.title}
                </h2>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", margin: "0 0 1rem 0" }}>
                  {art.summary}
                </p>
                <a href={art.href} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600 }}>
                  Read Specification →
                </a>
              </article>
            ))}
          </div>

          <div className="cta-row">
            <Link href="/docs" className="btn btn-primary">Documentation Portal</Link>
            <Link href="/case-studies" className="btn btn-secondary">Laboratory Case Studies</Link>
          </div>
        </div>
      </section>
    </>
  );
}
