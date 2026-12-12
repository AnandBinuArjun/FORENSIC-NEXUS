import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChecksumCopy } from "@/components/ChecksumCopy";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { estimateReadingMinutes, getAllKbSlugs, getKbArticleBySlug } from "@/lib/knowledge-base/articles";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getAllKbSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getKbArticleBySlug(slug);
  if (!article) return { title: "Article Not Found" };
  return {
    title: `${article.title} — Knowledge Base`,
    description: article.summary,
    alternates: { canonical: `/knowledge-base/${article.slug}` },
  };
}

export default async function KbArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article = getKbArticleBySlug(slug);
  if (!article) notFound();

  const readMins = estimateReadingMinutes(article);
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: article.title,
    description: article.summary,
    datePublished: article.publishedAt,
    dateModified: article.lastReviewed,
    author: { "@type": "Person", name: article.author, url: SITE.author.website },
    publisher: { "@type": "Organization", name: SITE.name, url: SITE.url },
    url: `${SITE.url}/knowledge-base/${article.slug}`,
  };

  const related = article.relatedSlugs
    .map((s) => getKbArticleBySlug(s))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Knowledge Base", path: "/knowledge-base" },
          { name: article.title, path: `/knowledge-base/${article.slug}` },
        ])}
      />
      <JsonLd data={articleSchema} />
      <section className="section">
        <div className="container">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Knowledge Base", href: "/knowledge-base" },
              { label: article.title },
            ]}
          />

          <div className="docs-layout">
            <aside aria-label="Article details" className="editorial-box">
              <p className="eyebrow" style={{ marginBottom: "0.5rem" }}>Article Info</p>
              <dl style={{ margin: 0, display: "grid", gap: "0.55rem", fontSize: "0.86rem" }}>
                <div><dt style={{ color: "var(--text-muted)" }}>Author</dt><dd style={{ margin: 0, fontWeight: 600 }}>{article.author}</dd></div>
                <div><dt style={{ color: "var(--text-muted)" }}>Published</dt><dd className="mono" style={{ margin: 0 }}>{article.publishedAt}</dd></div>
                <div><dt style={{ color: "var(--text-muted)" }}>Last Reviewed</dt><dd className="mono" style={{ margin: 0 }}>{article.lastReviewed}</dd></div>
                <div><dt style={{ color: "var(--text-muted)" }}>Reading Time</dt><dd style={{ margin: 0 }}>{readMins} min read</dd></div>
              </dl>
              <div style={{ marginTop: "1.1rem", paddingTop: "0.9rem", borderTop: "1px solid var(--border)" }}>
                <a href={`${SITE.repoUrl}/blob/main/${article.sourceFile}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: "0.84rem", fontWeight: 600 }}>
                  Source on GitHub ↗
                </a>
              </div>
            </aside>

            <article>
              <span className="badge badge-info" style={{ marginBottom: "0.65rem" }}>{article.category}</span>
              <h1 className="page-title">{article.title}</h1>
              <p className="lead" style={{ maxWidth: "68ch", marginBottom: "2rem" }}>{article.summary}</p>

              {article.sections.map((sec) => (
                <section key={sec.id} id={sec.id} style={{ marginBottom: "2rem" }}>
                  <h2 className="section-title" style={{ fontSize: "1.45rem" }}>{sec.heading}</h2>
                  {sec.paragraphs.map((p) => (
                    <p key={p.slice(0, 32)} style={{ color: "var(--text-secondary)", maxWidth: "70ch" }}>{p}</p>
                  ))}
                  {sec.bullets && (
                    <ul style={{ color: "var(--text-secondary)", maxWidth: "70ch", lineHeight: 1.65 }}>
                      {sec.bullets.map((b) => (
                        <li key={b.slice(0, 32)}>{b}</li>
                      ))}
                    </ul>
                  )}
                  {sec.code && <ChecksumCopy label={sec.code.label} value={sec.code.content} />}
                </section>
              ))}

              <section style={{ borderTop: "1px solid var(--border)", paddingTop: "1.5rem", marginTop: "2rem" }}>
                <h2 style={{ fontSize: "1.15rem", margin: "0 0 0.65rem 0" }}>Repository References</h2>
                <ul style={{ margin: "0 0 1.5rem 0", paddingLeft: "1.2rem" }}>
                  {article.references.map((r) => (
                    <li key={r.href}>
                      <a href={r.href} target="_blank" rel="noopener noreferrer">{r.label} ↗</a>
                    </li>
                  ))}
                </ul>

                {related.length > 0 && (
                  <>
                    <h2 style={{ fontSize: "1.15rem", margin: "0 0 0.65rem 0" }}>Related Articles</h2>
                    <div className="grid-2">
                      {related.map((rel) => (
                        <Link key={rel.slug} href={`/knowledge-base/${rel.slug}`} className="editorial-box" style={{ textDecoration: "none" }}>
                          <strong style={{ color: "var(--text-primary)", display: "block" }}>{rel.title}</strong>
                          <span style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>{rel.category}</span>
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </section>
            </article>

            <aside className="docs-toc" aria-label="On this page">
              <p className="eyebrow" style={{ marginBottom: "0.55rem" }}>On This Page</p>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.45rem", fontSize: "0.84rem" }}>
                {article.sections.map((sec) => (
                  <li key={sec.id}>
                    <a href={`#${sec.id}`} style={{ color: "var(--text-muted)" }}>{sec.heading}</a>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
