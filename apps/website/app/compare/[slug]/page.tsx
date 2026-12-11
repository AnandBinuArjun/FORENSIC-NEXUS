import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CapabilityLegend } from "@/components/comparison/CapabilityLegend";
import { ComparisonDisclaimer } from "@/components/comparison/ComparisonDisclaimer";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import {
  CAPABILITIES,
  getAllCompareSlugs,
  getAssessment,
  getComparedProducts,
  getProductByCompareSlug,
  getProductById,
  getSourceById,
} from "@/lib/comparison/queries";
import { STATUS_META } from "@/lib/comparison/types";
import { buildBreadcrumbSchema } from "@/lib/schema";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getAllCompareSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const competitor = getProductByCompareSlug(slug);
  if (!competitor) return { title: "Comparison Not Found" };
  return {
    title: `ForensicNexus vs ${competitor.name} — Digital Forensics Comparison`,
    description: `Evidence-backed comparison of ForensicNexus (Apache-2.0, v0.1.0-alpha) vs ${competitor.name} (${competitor.vendor}): licensing, acquisition, preservation, analysis, AI, reporting, and honest trade-offs.`,
    alternates: { canonical: `/compare/${slug}` },
  };
}

export default async function CompetitorComparisonPage({ params }: PageProps) {
  const { slug } = await params;
  const fn = getProductById("forensicnexus");
  const comp = getProductByCompareSlug(slug);
  if (!fn || !comp) notFound();

  const related = getComparedProducts()
    .filter((p) => p.compare_slug && p.id !== comp.id)
    .slice(0, 4);

  const allSourceIds = Array.from(new Set([...fn.source_ids, ...comp.source_ids]));

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Compare", path: "/compare" },
          { name: `ForensicNexus vs ${comp.name}`, path: `/compare/${slug}` },
        ])}
      />

      <section className="section">
        <div className="container">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Compare", href: "/compare" },
              { label: `ForensicNexus vs ${comp.name}` },
            ]}
          />

          <p className="eyebrow">EVIDENCE-BACKED PLATFORM COMPARISON · REVIEWED {comp.verified_at}</p>
          <h1 className="page-title">ForensicNexus vs {comp.name}</h1>
          <p className="lead">
            An objective, source-referenced comparison between{" "}
            <strong>ForensicNexus ({fn.version}, {fn.licence})</strong> and{" "}
            <strong>{comp.name} ({comp.vendor}, {comp.licence})</strong>—including where{" "}
            {comp.name} is stronger and when both tools work best together.
          </p>

          {/* Identity & Licensing Summary */}
          <div className="grid-2" style={{ marginBottom: "2.25rem" }}>
            <div className="editorial-box" style={{ background: "var(--bg-sage)" }}>
              <span className="badge badge-alpha" style={{ marginBottom: "0.55rem" }}>{fn.maturity}</span>
              <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.3rem", margin: "0 0 0.5rem 0" }}>
                {fn.name}
              </h2>
              <p style={{ margin: "0 0 0.75rem 0", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
                {fn.primary_use_case}
              </p>
              <ul style={{ margin: 0, paddingLeft: "1.1rem", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
                <li><strong>Licence &amp; Pricing:</strong> {fn.licence} · {fn.pricing_model}</li>
                <li><strong>Version:</strong> {fn.version}</li>
                <li><strong>Platforms:</strong> {fn.supported_platforms.join(", ")}</li>
              </ul>
            </div>

            <div className="editorial-box">
              <span className="badge badge-info" style={{ marginBottom: "0.55rem" }}>{comp.maturity}</span>
              <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.3rem", margin: "0 0 0.5rem 0" }}>
                {comp.name}
              </h2>
              <p style={{ margin: "0 0 0.75rem 0", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
                {comp.primary_use_case}
              </p>
              <ul style={{ margin: 0, paddingLeft: "1.1rem", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
                <li><strong>Licence &amp; Pricing:</strong> {comp.licence} · {comp.pricing_model}</li>
                <li><strong>Edition / Version:</strong> {comp.edition} ({comp.version})</li>
                <li><strong>Platforms:</strong> {comp.supported_platforms.join(", ")}</li>
              </ul>
            </div>
          </div>

          {/* Strengths & Limitations of Both */}
          <div className="grid-2" style={{ marginBottom: "2.25rem" }}>
            <div className="editorial-box">
              <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.18rem", margin: "0 0 0.65rem 0" }}>
                Where ForensicNexus Is Strong
              </h2>
              <ul style={{ margin: "0 0 1rem 0", paddingLeft: "1.15rem", fontSize: "0.9rem", color: "var(--text-secondary)" }}>
                {fn.strengths.map((s) => <li key={s}>{s}</li>)}
              </ul>
              <h3 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1rem", margin: "0 0 0.45rem 0", color: "var(--status-warning-text)" }}>
                ForensicNexus Limitations
              </h3>
              <ul style={{ margin: 0, paddingLeft: "1.15rem", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                {fn.limitations.map((l) => <li key={l}>{l}</li>)}
              </ul>
            </div>

            <div className="editorial-box">
              <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.18rem", margin: "0 0 0.65rem 0" }}>
                Where {comp.name} Is Strong
              </h2>
              <ul style={{ margin: "0 0 1rem 0", paddingLeft: "1.15rem", fontSize: "0.9rem", color: "var(--text-secondary)" }}>
                {comp.strengths.map((s) => <li key={s}>{s}</li>)}
              </ul>
              <h3 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1rem", margin: "0 0 0.45rem 0", color: "var(--status-warning-text)" }}>
                {comp.name} Limitations
              </h3>
              <ul style={{ margin: 0, paddingLeft: "1.15rem", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                {comp.limitations.map((l) => <li key={l}>{l}</li>)}
              </ul>
            </div>
          </div>

          <div className="callout callout-info" style={{ marginBottom: "2.25rem" }}>
            <strong>When to Use Both Tools Together:</strong> {comp.when_to_use_together}
          </div>

          {/* Side-by-Side Capability Table */}
          <h2 className="section-title" style={{ fontSize: "1.6rem" }}>
            Side-by-Side Capability Comparison ({CAPABILITIES.length} Criteria)
          </h2>
          <CapabilityLegend />
          <div className="table-wrap" style={{ marginBottom: "2.25rem" }}>
            <table className="editorial-table">
              <thead>
                <tr>
                  <th style={{ minWidth: "240px" }}>Capability</th>
                  <th style={{ background: "var(--bg-sage)", color: "var(--text-primary)" }}>ForensicNexus ({fn.version})</th>
                  <th>{comp.name} ({comp.version})</th>
                </tr>
              </thead>
              <tbody>
                {CAPABILITIES.map((cap) => {
                  const fnCell = getAssessment(fn.id, cap.id);
                  const compCell = getAssessment(comp.id, cap.id);
                  const fnMeta = fnCell ? STATUS_META[fnCell.status] : STATUS_META.UNKNOWN;
                  const compMeta = compCell ? STATUS_META[compCell.status] : STATUS_META.UNKNOWN;
                  return (
                    <tr key={cap.id}>
                      <td>
                        <div className="mono" style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>{cap.category}</div>
                        <strong>{cap.name}</strong>
                      </td>
                      <td style={{ background: "rgba(232, 243, 237, 0.35)" }}>
                        <span className={`badge ${fnMeta.badgeClass}`} style={{ marginBottom: "0.35rem" }}>
                          {fnMeta.symbol} {fnMeta.short}
                        </span>
                        <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>{fnCell?.explanation}</div>
                      </td>
                      <td>
                        <span className={`badge ${compMeta.badgeClass}`} style={{ marginBottom: "0.35rem" }}>
                          {compMeta.symbol} {compMeta.short}
                        </span>
                        <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>{compCell?.explanation}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Sources */}
          <div className="editorial-box" style={{ marginBottom: "2rem" }}>
            <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.15rem", margin: "0 0 0.65rem 0" }}>
              Verified Source References
            </h2>
            <ul style={{ margin: 0, paddingLeft: "1.15rem" }}>
              {allSourceIds.map((sid) => {
                const s = getSourceById(sid);
                if (!s) return null;
                return (
                  <li key={sid}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>{" "}
                    <span className="mono" style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                      ({s.publisher}, verified {s.verified_at})
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Related Comparisons */}
          <div style={{ marginBottom: "2rem" }}>
            <h2 className="section-title" style={{ fontSize: "1.35rem" }}>Related Comparisons</h2>
            <div className="cta-row">
              {related.map((r) => (
                <Link key={r.id} href={`/compare/${r.compare_slug}`} className="btn btn-secondary">
                  ForensicNexus vs {r.name}
                </Link>
              ))}
              <Link href={`/compare/matrix?products=forensicnexus,${comp.id}`} className="btn btn-primary">
                Open in Interactive Matrix →
              </Link>
            </div>
          </div>

          <ComparisonDisclaimer />
        </div>
      </section>
    </>
  );
}
