import Link from "next/link";
import { ChecksumCopy } from "@/components/ChecksumCopy";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { getDocSections, getPublishedDocs } from "@/lib/documentation/registry";
import type { DocArticle } from "@/lib/documentation/types";
import { SITE } from "@/lib/site";
import { DocsSearch } from "./DocsSearch";

export function DocsShell({ article }: { article: DocArticle }) {
  const sections = getDocSections();
  const allDocs = getPublishedDocs();
  const currentIdx = allDocs.findIndex((d) => d.slug.join("/") === article.slug.join("/"));
  const prevDoc = currentIdx > 0 ? allDocs[currentIdx - 1] : null;
  const nextDoc = currentIdx >= 0 && currentIdx < allDocs.length - 1 ? allDocs[currentIdx + 1] : null;

  return (
    <section className="section">
      <div className="container">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Docs", href: "/docs" },
            { label: article.sectionLabel, href: "/docs" },
            { label: article.title },
          ]}
        />

        <DocsSearch />

        <div className="docs-layout">
          {/* Left Navigation Sidebar */}
          <aside aria-label="Documentation Navigation" className="editorial-box" style={{ padding: "1.15rem" }}>
            <div style={{ marginBottom: "1rem", paddingBottom: "0.75rem", borderBottom: "1px solid var(--border)" }}>
              <span className="badge badge-alpha">Docs: {SITE.version}</span>
            </div>
            {sections.map((sec) => (
              <div key={sec.key} style={{ marginBottom: "1rem" }}>
                <p className="eyebrow" style={{ fontSize: "0.7rem", marginBottom: "0.4rem" }}>
                  {sec.label}
                </p>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.35rem", fontSize: "0.86rem" }}>
                  {sec.articles.map((item) => {
                    const active = item.slug.join("/") === article.slug.join("/");
                    return (
                      <li key={item.slug.join("/")}>
                        <Link
                          href={`/docs/${item.slug.join("/")}`}
                          aria-current={active ? "page" : undefined}
                          style={{
                            color: active ? "var(--brand)" : "var(--text-secondary)",
                            fontWeight: active ? 700 : 500,
                          }}
                        >
                          {item.title}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            <div style={{ paddingTop: "0.75rem", borderTop: "1px solid var(--border)", display: "grid", gap: "0.4rem", fontSize: "0.85rem" }}>
              <Link href="/docs/api" style={{ fontWeight: 600 }}>API Reference (OpenAPI) →</Link>
              <Link href="/learn" style={{ fontWeight: 600 }}>Learning Academy →</Link>
              <Link href="/help" style={{ fontWeight: 600 }}>Help &amp; Troubleshooting →</Link>
            </div>
          </aside>

          {/* Central Reading Column */}
          <article>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", marginBottom: "0.8rem" }}>
              <span className="badge badge-info">{article.productVersion}</span>
              <span className={`badge ${article.featureStatus === "AVAILABLE" ? "badge-supported" : "badge-alpha"}`}>
                Feature: {article.featureStatus}
              </span>
              <span className="badge">Validation: {article.validationStatus}</span>
            </div>

            <h1 className="page-title" style={{ fontSize: "clamp(1.75rem, 3vw, 2.45rem)" }}>
              {article.title}
            </h1>
            <p className="lead" style={{ marginBottom: "1.25rem" }}>
              {article.description}
            </p>

            <div className="editorial-box" style={{ marginBottom: "1.75rem", padding: "1rem 1.2rem", background: "var(--bg-canvas)" }}>
              <div className="mono" style={{ fontSize: "0.78rem", color: "var(--text-secondary)", display: "grid", gap: "0.3rem" }}>
                <div><strong>Audience:</strong> {article.audience.join(", ")}</div>
                <div><strong>Applicable Editions:</strong> {article.editions.join(" · ")}</div>
                <div><strong>Last Reviewed:</strong> {article.lastReviewed} · <strong>Source Files:</strong> {article.sourceFiles.join(", ")}</div>
              </div>
              {article.prerequisites.length > 0 && (
                <div style={{ marginTop: "0.65rem", fontSize: "0.85rem" }}>
                  <strong>Prerequisites:</strong> {article.prerequisites.join(" · ")}
                </div>
              )}
            </div>

            {article.screenshot && (
              <figure className="screenshot-showcase" style={{ margin: "0 0 2rem 0" }}>
                <div className="screenshot-chrome">
                  <span>{article.title}</span>
                  <span>Genuine Application Capture</span>
                </div>
                <img src={article.screenshot.src} alt={article.screenshot.alt} width={1440} height={900} />
                <figcaption style={{ padding: "0.65rem 1rem", fontSize: "0.82rem", color: "var(--text-on-dark-secondary)" }}>
                  {article.screenshot.caption}
                </figcaption>
              </figure>
            )}

            {article.blocks.map((block) => (
              <section key={block.id} id={block.id} style={{ marginBottom: "2rem" }}>
                <h2 className="section-title" style={{ fontSize: "1.45rem" }}>
                  {block.heading}
                </h2>
                {block.paragraphs.map((p) => (
                  <p key={p} style={{ color: "var(--text-secondary)", margin: "0 0 0.9rem 0" }}>
                    {p}
                  </p>
                ))}
                {block.bullets && (
                  <ul style={{ paddingLeft: "1.2rem", color: "var(--text-secondary)", margin: "0 0 1rem 0", display: "grid", gap: "0.4rem" }}>
                    {block.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
                {block.code && <ChecksumCopy label={block.code.label} value={block.code.content} />}
                {block.callout && (
                  <div className={`callout ${block.callout.tone === "info" ? "callout-info" : ""}`} style={{ marginTop: "1rem" }}>
                    <strong>{block.callout.title}:</strong> {block.callout.text}
                  </div>
                )}
              </section>
            ))}

            {/* Feedback & Edit Links */}
            <div
              className="editorial-box"
              style={{ marginTop: "2.25rem", marginBottom: "1.5rem", display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "1rem", alignItems: "center" }}
            >
              <span style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                Found an error or outdated command on this page?
              </span>
              <div className="cta-row">
                <a
                  href={`${SITE.repoUrl}/blob/main/${article.githubEditPath}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                  style={{ minHeight: "36px", padding: "0.3rem 0.8rem", fontSize: "0.82rem" }}
                >
                  Edit on GitHub
                </a>
                <a
                  href={`${SITE.issuesUrl}/new?title=Docs+feedback:+${encodeURIComponent(article.title)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                  style={{ minHeight: "36px", padding: "0.3rem 0.8rem", fontSize: "0.82rem" }}
                >
                  Report Issue
                </a>
              </div>
            </div>

            {/* Prev / Next Pagination */}
            <nav aria-label="Article pagination" style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
              {prevDoc ? (
                <Link href={`/docs/${prevDoc.slug.join("/")}`} className="btn btn-secondary">
                  ← {prevDoc.title}
                </Link>
              ) : (
                <span />
              )}
              {nextDoc && (
                <Link href={`/docs/${nextDoc.slug.join("/")}`} className="btn btn-primary">
                  {nextDoc.title} →
                </Link>
              )}
            </nav>
          </article>

          {/* Right Table of Contents */}
          <aside className="docs-toc" aria-label="On this page">
            <p className="eyebrow" style={{ marginBottom: "0.55rem" }}>On This Page</p>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.45rem", fontSize: "0.84rem" }}>
              {article.blocks.map((b) => (
                <li key={b.id}>
                  <a href={`#${b.id}`} style={{ color: "var(--text-muted)" }}>
                    {b.heading}
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}
