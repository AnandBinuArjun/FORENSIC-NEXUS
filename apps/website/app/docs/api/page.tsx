import type { Metadata } from "next";
import Link from "next/link";
import { ApiExplorer } from "@/components/documentation/ApiExplorer";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { OPENAPI_SUMMARY } from "@/lib/documentation/registry";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "OpenAPI Reference — ForensicNexus FastAPI Endpoints",
  description:
    "Machine-generated REST API reference from contracts/openapi.json covering all 27 ForensicNexus FastAPI endpoints, authentication requirements, and copyable examples.",
  alternates: { canonical: "/docs/api" },
};

export default function ApiReferencePage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Documentation", path: "/docs" },
          { name: "API Reference", path: "/docs/api" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Documentation", href: "/docs" },
              { label: "API Reference" },
            ]}
          />

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
            <span className="badge badge-info">OpenAPI {OPENAPI_SUMMARY.openapi_version}</span>
            <span className="badge badge-verified">{OPENAPI_SUMMARY.endpoint_count} Verified Endpoints</span>
            <span className="badge badge-alpha">API v{OPENAPI_SUMMARY.api_version}</span>
          </div>

          <h1 className="page-title">ForensicNexus REST API Reference</h1>
          <p className="lead" style={{ maxWidth: "70ch", marginBottom: "1.5rem" }}>
            Generated directly from{" "}
            <a
              href={`${SITE.repoUrl}/blob/main/contracts/openapi.json`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <code>contracts/openapi.json</code>
            </a>{" "}
            via <code>scripts/documentation/generate_api_reference.py</code>. No endpoints are invented or
            hand-typed outside the committed OpenAPI contract.
          </p>

          <div className="editorial-box" style={{ marginBottom: "1.75rem", background: "var(--surface-soft)" }}>
            <strong>Authentication &amp; Tenant Isolation Notice:</strong> Protected endpoints require a valid bearer
            session token (OIDC JWT in Enterprise mode, or per-launch Rust-managed loopback bearer token in Local
            Workstation mode). Cross-tenant resource probes return <code>404 Not Found</code> under PostgreSQL{" "}
            <code>FORCE ROW LEVEL SECURITY</code>.
          </div>

          <ApiExplorer summary={OPENAPI_SUMMARY} />

          <div style={{ marginTop: "2rem", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
            <Link href="/docs">← Back to Documentation Centre</Link>
            <a
              href={`${SITE.repoUrl}/blob/main/contracts/openapi.json`}
              target="_blank"
              rel="noopener noreferrer"
            >
              View raw contracts/openapi.json on GitHub ↗
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
