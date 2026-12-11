import type { Metadata } from "next";
import { ComparisonDisclaimer } from "@/components/comparison/ComparisonDisclaimer";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { SOURCES } from "@/lib/comparison/queries";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Comparison Source Registry",
  description:
    "Auditable registry of all official vendor documentation, licensing pages, and public repositories cited across the ForensicNexus Comparison Centre.",
  alternates: { canonical: "/compare/sources" },
};

export default function CompareSourcesPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Compare", path: "/compare" },
          { name: "Sources", path: "/compare/sources" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Compare", href: "/compare" },
              { label: "Sources" },
            ]}
          />
          <p className="eyebrow">AUDITABLE CITATIONS ({SOURCES.length} SOURCES)</p>
          <h1 className="page-title">Official Source Registry</h1>
          <p className="lead">
            Every product and capability entry in the Comparison Centre links to one or more
            official public sources listed below.
          </p>

          <div className="table-wrap" style={{ marginBottom: "2rem" }}>
            <table className="editorial-table">
              <thead>
                <tr>
                  <th>Source ID</th>
                  <th>Title</th>
                  <th>Publisher</th>
                  <th>Type</th>
                  <th>Verified</th>
                </tr>
              </thead>
              <tbody>
                {SOURCES.map((src) => (
                  <tr key={src.id}>
                    <td className="mono" style={{ fontSize: "0.78rem" }}>{src.id}</td>
                    <td>
                      <a href={src.url} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600 }}>
                        {src.title}
                      </a>
                    </td>
                    <td>{src.publisher}</td>
                    <td className="mono" style={{ fontSize: "0.78rem" }}>{src.source_type}</td>
                    <td className="mono" style={{ fontSize: "0.78rem" }}>{src.verified_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ComparisonDisclaimer />
        </div>
      </section>
    </>
  );
}
