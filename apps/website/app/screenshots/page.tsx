import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { ALL_SCREENSHOTS } from "@/lib/site";

export const metadata: Metadata = {
  title: "Genuine Application Screenshots",
  description:
    "Browse authentic screenshots of ForensicNexus (NEXUS Evidence Intelligence Studio) captured from synthetic laboratory investigations.",
  alternates: { canonical: "/screenshots" },
};

export default function ScreenshotsPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Screenshots", path: "/screenshots" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Screenshots" }]} />
          <p className="eyebrow">AUTHENTIC PRODUCT CAPTURES</p>
          <h1 className="page-title">NEXUS Evidence Intelligence Studio</h1>
          <p className="lead">
            Every screenshot below is captured directly from the running ForensicNexus application
            against synthetic laboratory fixtures—never fabricated mockups or customer data.
          </p>

          <div className="grid-2">
            {ALL_SCREENSHOTS.map((shot) => (
              <figure key={shot.file} style={{ margin: 0 }}>
                <div className="screenshot-showcase" style={{ marginBottom: "0.9rem" }}>
                  <div className="screenshot-chrome">
                    <span>{shot.title}</span>
                    <span>{shot.status}</span>
                  </div>
                  <img src={shot.file} alt={shot.title} width={1440} height={900} loading="lazy" />
                </div>
                <figcaption>
                  <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.08rem", margin: "0 0 0.25rem 0" }}>
                    {shot.title}
                  </h2>
                  <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                    {shot.caption}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
