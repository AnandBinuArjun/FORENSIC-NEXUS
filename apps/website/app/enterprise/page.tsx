import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "ForensicNexus Enterprise",
  description:
    "Self-hosted, multi-tenant DFIR architecture with PostgreSQL Row-Level Security, S3 Object Lock WORM storage, OIDC authentication, and air-gapped deployment support.",
  alternates: { canonical: "/enterprise" },
};

export default function EnterprisePage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Enterprise", path: "/enterprise" },
        ])}
      />
      <section className="section">
        <div className="container">
          <p className="eyebrow">Self-Hosted Multi-Tenant Architecture</p>
          <h1 className="page-title">ForensicNexus Enterprise</h1>
          <p className="lead">
            Designed for self-hosted, private cloud, hybrid, and optional air-gapped DFIR
            environments—free and open-source under the Apache-2.0 licence with zero vendor lock-in.
          </p>

          <div className="grid-2" style={{ marginBottom: "2rem" }}>
            <div className="panel">
              <h3>Tenant &amp; Case Isolation</h3>
              <p>
                PostgreSQL <span className="mono">FORCE ROW LEVEL SECURITY</span> isolates cases,
                evidence records, findings, and audit logs across tenants, paired with fail-closed
                HTTP 404 masking for non-members.
              </p>
            </div>
            <div className="panel">
              <h3>Immutable Evidence Preservation</h3>
              <p>
                Supports S3-compatible Object Lock (MinIO / AWS S3) for WORM retention locks and
                legal holds, verified continuously against stored SHA-256 digests.
              </p>
            </div>
            <div className="panel">
              <h3>Fail-Closed Production Posture</h3>
              <p>
                Startup security validation refuses weak secrets, unconfigured OIDC issuers, or
                unvalidated forensic adapters in production mode.
              </p>
            </div>
            <div className="panel">
              <h3>Air-Gapped &amp; Local AI Ready</h3>
              <p>
                Cloud AI egress is disabled by default (<span className="mono">CLOUD_AI_ENABLED=false</span>).
                Optional local inference runs against self-hosted Ollama models inside your perimeter.
              </p>
            </div>
          </div>

          <div className="cta-row">
            <Link href="/security" className="btn btn-primary">
              Security Architecture
            </Link>
            <Link href="/system-requirements" className="btn btn-secondary">
              Enterprise Infrastructure Requirements
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
