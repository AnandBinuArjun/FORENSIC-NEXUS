import { SITE } from "@/lib/site";

export function ComparisonDisclaimer() {
  return (
    <aside className="callout" aria-label="Comparison methodology and trademark disclaimer">
      <strong>Independent Comparison &amp; Trademark Notice:</strong> ForensicNexus is an
      independent open-source project. Third-party product names and trademarks belong to their
      respective owners. Comparisons are based on publicly available information and identified
      product versions. Capabilities, licensing and pricing may change. Inclusion does not imply
      affiliation or endorsement.{" "}
      <a
        href={`${SITE.issuesUrl}/new?title=Comparison+correction+request`}
        target="_blank"
        rel="noopener noreferrer"
        style={{ fontWeight: 700, textDecoration: "underline" }}
      >
        Report an inaccurate comparison →
      </a>
    </aside>
  );
}
