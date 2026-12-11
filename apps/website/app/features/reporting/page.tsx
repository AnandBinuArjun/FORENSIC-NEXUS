import type { Metadata } from "next";
import Link from "next/link";
import { ChecksumCopy } from "@/components/ChecksumCopy";
import { Breadcrumbs, FinalCTA } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { getReleasesManifest } from "@/lib/releases";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Signed Forensic Reporting",
  description:
    "Export Ed25519-signed forensic reports in PDF, DOCX, JSON, HTML, and Markdown and verify them offline with tools/verify_report.py.",
  alternates: { canonical: "/features/reporting" },
};

export default function ReportingFeaturePage() {
  const releases = getReleasesManifest();
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Features", path: "/features" },
          { name: "Signed Reporting", path: "/features/reporting" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Features", href: "/features" },
              { label: "Signed Reporting" },
            ]}
          />
          <p className="eyebrow">SIGNED FORENSIC REPORTING</p>
          <h1 className="page-title">Conclusions others can verify.</h1>
          <p className="lead">
            Produce investigator-approved reports in PDF, DOCX, JSON, HTML, and Markdown with
            embedded SHA-256 artefact digests and detached Ed25519 signatures.
          </p>

          <figure className="screenshot-showcase" style={{ margin: "0 0 2.5rem 0" }}>
            <div className="screenshot-chrome">
              <span>Findings &amp; Signed Report Exports</span>
              <span>5 Formats · Offline Verifiable</span>
            </div>
            <img src="/screenshots/06-findings-reports.png" alt="ForensicNexus Signed Report Exports" width={1440} height={900} />
          </figure>

          <div className="grid-2">
            <div>
              <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.35rem", margin: "0 0 0.75rem 0" }}>
                Independent Offline Verification
              </h2>
              <p style={{ color: "var(--text-secondary)", marginBottom: "1rem" }}>
                Recipients can detect 1-byte tampering, wrong signing keys, or revoked keys offline
                without connecting to the ForensicNexus server.
              </p>
              <ChecksumCopy
                label="Offline Report Verifier CLI"
                value={`python tools/verify_report.py \\
  --report case-01-report.json \\
  --signature case-01-report.json.sig \\
  --public-key custody-ed25519.pub`}
              />
            </div>

            <div className="callout">
              <strong>Legal Admissibility Clarification:</strong> Digital signatures verify document
              integrity and cryptographic provenance after export. Legal admissibility depends on
              jurisdiction, investigator qualification, acquisition procedure, and independent review.
              <div style={{ marginTop: "1rem" }}>
                <Link href="/trust" className="btn btn-secondary">
                  View Trust Centre →
                </Link>
              </div>
            </div>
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
