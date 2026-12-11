import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Features & Forensic Capabilities",
  description:
    "Explore ForensicNexus capabilities: immutable evidence vault, Ed25519 chain of custody, timeline reconstruction, entity graph, isolated workers, and local-first AI.",
  alternates: { canonical: "/features" },
};

const CAPABILITIES = [
  {
    status: "Implemented & Tested",
    badge: "badge-verified",
    title: "Immutable Evidence Vault & Streaming SHA-256",
    detail:
      "Evidence files are hashed incrementally on ingest and stored read-only. Enterprise deployments support S3-compatible Object Lock (WORM) retention policies.",
  },
  {
    status: "Implemented & Tested",
    badge: "badge-verified",
    title: "Append-Only Cryptographic Chain of Custody",
    detail:
      "Every acquisition, verification, examination, and export event is linked in a tamper-evident custody ledger signed with Ed25519 keys.",
  },
  {
    status: "Implemented & Tested",
    badge: "badge-verified",
    title: "Multi-Tenant PostgreSQL Row-Level Security",
    detail:
      "All tenant-scoped tables enforce `FORCE ROW LEVEL SECURITY` with non-member 404 masking and zero `BYPASSRLS` privileges for runtime roles.",
  },
  {
    status: "Implemented & Tested",
    badge: "badge-verified",
    title: "Five Signed Forensic Report Formats",
    detail:
      "Export investigator-reviewed findings in JSON, HTML, Markdown, CSV, and PDF with embedded artefact hashes and independent CLI verification.",
  },
  {
    status: "Laboratory Validated",
    badge: "badge-info",
    title: "Local-First Grounded AI Assistant",
    detail:
      "Disabled for cloud egress by default (`CLOUD_AI_ENABLED=false`). Enforces citation grounding and abstention when evidence is absent; zero write or approval permissions.",
  },
  {
    status: "Blocked / Pending External Dataset",
    badge: "badge-blocked",
    title: "Volatility 3 Reference Memory Forensics",
    detail:
      "Adapter scaffolding exists, but external validation against authorised NIST CFReDS / Digital Corpora reference memory images remains pending.",
  },
];

export default function FeaturesPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Features", path: "/features" },
        ])}
      />
      <section className="section">
        <div className="container">
          <p className="eyebrow">Capabilities &amp; Maturity Matrix</p>
          <h1 className="page-title">Engineered for Verifiable Investigations</h1>
          <p className="lead">
            ForensicNexus clearly distinguishes capabilities verified in automated laboratory tests
            from experimental or blocked forensic adapters.
          </p>

          <div className="grid-2">
            {CAPABILITIES.map((cap) => (
              <div key={cap.title} className="panel">
                <div style={{ marginBottom: "0.65rem" }}>
                  <span className={`badge ${cap.badge}`}>{cap.status}</span>
                </div>
                <h3>{cap.title}</h3>
                <p>{cap.detail}</p>
              </div>
            ))}
          </div>

          <div className="cta-row" style={{ marginTop: "2rem" }}>
            <Link href="/screenshots" className="btn btn-primary">
              Inspect Genuine Screenshots
            </Link>
            <Link href="/trust" className="btn btn-secondary">
              View Validation Register
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
