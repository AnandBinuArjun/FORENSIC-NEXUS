import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, FinalCTA } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { getReleasesManifest } from "@/lib/releases";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Evidence Management & Cryptographic Chain of Custody",
  description:
    "How ForensicNexus handles streaming SHA-256 ingestion, read-only evidence preservation, S3 Object Lock WORM, and Ed25519 chain-of-custody logging.",
  alternates: { canonical: "/features/evidence-management" },
};

export default function EvidenceManagementPage() {
  const releases = getReleasesManifest();
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Features", path: "/features" },
          { name: "Evidence Management", path: "/features/evidence-management" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Features", href: "/features" },
              { label: "Evidence Management" },
            ]}
          />
          <p className="eyebrow">01 / EVIDENCE MANAGEMENT</p>
          <h1 className="page-title">Trust begins with the original evidence.</h1>
          <p className="lead">
            ForensicNexus hashes evidence incrementally at intake, stores original bytes read-only,
            and records every custody transition in an append-only Ed25519-signed ledger.
          </p>

          <figure className="screenshot-showcase" style={{ margin: "0 0 2.5rem 0" }}>
            <div className="screenshot-chrome">
              <span>Evidence Vault &amp; Chain-of-Custody Ledger</span>
              <span>Genuine Application Capture</span>
            </div>
            <img
              src="/screenshots/12-custody-ledger.png"
              alt="ForensicNexus Chain of Custody Ledger"
              width={1440}
              height={900}
            />
          </figure>

          <div className="grid-2">
            <div>
              <div className="editorial-rule-item">
                <span className="eyebrow">01 · Streaming Intake</span>
                <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.2rem", margin: "0 0 0.4rem 0" }}>
                  O(1) Memory SHA-256 Verification
                </h2>
                <p style={{ margin: 0, color: "var(--text-secondary)" }}>
                  Benchmarked at 1.01 MiB peak Python heap on 1 GiB streaming uploads (318 MiB/s)
                  with hostile archive path-traversal and symlink rejection.
                </p>
              </div>
              <div className="editorial-rule-item">
                <span className="eyebrow">02 · WORM Preservation</span>
                <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.2rem", margin: "0 0 0.4rem 0" }}>
                  Read-Only Originals &amp; Legal Holds
                </h2>
                <p style={{ margin: 0, color: "var(--text-secondary)" }}>
                  Enterprise deployments support S3-compatible Object Lock (COMPLIANCE mode) and
                  retention locks. Local workstation mode is clearly disclosed as single-user local
                  storage without WORM equivalence.
                </p>
              </div>
            </div>

            <div className="editorial-box">
              <span className="badge badge-supported" style={{ marginBottom: "0.75rem" }}>
                Validation Status: CI-Verified
              </span>
              <h3 style={{ margin: "0 0 0.65rem 0" }}>Technical Boundaries &amp; Limitations</h3>
              <ul style={{ paddingLeft: "1.15rem", color: "var(--text-secondary)", margin: "0 0 1.25rem 0" }}>
                <li>Object Lock validated in CI against RustFS; live AWS S3 / MinIO staging tests remain pending.</li>
                <li>Independent cryptographic and DFIR peer review is required prior to production classification.</li>
              </ul>
              <Link href="/trust" className="btn btn-secondary">
                Inspect Validation Register →
              </Link>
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
