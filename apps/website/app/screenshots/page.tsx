import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SCREENSHOT_GALLERY } from "@/lib/site";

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
          <p className="eyebrow">Authentic Product Captures</p>
          <h1 className="page-title">NEXUS Evidence Intelligence Studio</h1>
          <p className="lead">
            All screenshots below were captured directly from the running ForensicNexus application
            using synthetic laboratory fixtures. No customer data or fabricated design mockups are
            shown.
          </p>

          <div className="grid-2">
            {SCREENSHOT_GALLERY.map((shot) => (
              <figure key={shot.file} className="screenshot-frame" style={{ margin: 0 }}>
                <img src={shot.file} alt={shot.title} loading="lazy" />
                <figcaption className="screenshot-caption">
                  <h3>{shot.title}</h3>
                  <p>{shot.caption}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
