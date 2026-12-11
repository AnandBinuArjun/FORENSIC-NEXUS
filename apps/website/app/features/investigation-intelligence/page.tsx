import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, FinalCTA } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { getReleasesManifest } from "@/lib/releases";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Investigation Intelligence — Timelines & Entity Graphs",
  description:
    "Chronological timeline reconstruction, evidence-backed entity graphs, and citation-grounded local AI assistance in ForensicNexus.",
  alternates: { canonical: "/features/investigation-intelligence" },
};

export default function InvestigationIntelligencePage() {
  const releases = getReleasesManifest();
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Features", path: "/features" },
          { name: "Investigation Intelligence", path: "/features/investigation-intelligence" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Features", href: "/features" },
              { label: "Investigation Intelligence" },
            ]}
          />
          <p className="eyebrow">03 / INVESTIGATION INTELLIGENCE</p>
          <h1 className="page-title">Connect the events. Understand the incident.</h1>
          <p className="lead">
            Correlate UTC timelines and inspect entity relationships directly anchored to preserved
            artefacts—augmented optionally by a read-only local AI assistant.
          </p>

          <div className="grid-2" style={{ marginBottom: "2.5rem" }}>
            <figure className="screenshot-showcase" style={{ margin: 0 }}>
              <div className="screenshot-chrome">
                <span>Chronological Timeline</span>
                <span>Synthetic Lab Case</span>
              </div>
              <img src="/screenshots/05-investigation-timeline.png" alt="ForensicNexus Investigation Timeline" width={1440} height={900} />
            </figure>
            <figure className="screenshot-showcase" style={{ margin: 0 }}>
              <div className="screenshot-chrome">
                <span>Entity &amp; Relationship Graph</span>
                <span>Synthetic Lab Case</span>
              </div>
              <img src="/screenshots/07-entity-graph.png" alt="ForensicNexus Entity Graph" width={1440} height={900} />
            </figure>
          </div>

          <div className="callout">
            <strong>AI &amp; Dataset Scope:</strong> Local AI assistance (`CLOUD_AI_ENABLED=false`)
            has passed the 4-scenario live Ollama smoke test in CI. The 100-scenario evaluation
            benchmark and NIST CFReDS external dataset validation remain pending.
          </div>

          <div style={{ marginTop: "1.5rem" }}>
            <Link href="/case-studies" className="btn btn-secondary">
              Inspect Synthetic Lab Case Studies →
            </Link>
          </div>
        </div>
      </section>
      <FinalCTA
        publishedReleaseCount={releases.published_release_count}
        latestRelease={releases.latest_release}
      />
    </>
  );
}
