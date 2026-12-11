import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "System Requirements",
  description:
    "Hardware, operating system, and infrastructure requirements for ForensicNexus Desktop, Web, and self-hosted Enterprise deployments.",
  alternates: { canonical: "/system-requirements" },
};

export default function SystemRequirementsPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "System Requirements", path: "/system-requirements" },
        ])}
      />
      <section className="section">
        <div className="container">
          <p className="eyebrow">Deployment Specifications</p>
          <h1 className="page-title">System Requirements</h1>
          <p className="lead">
            ForensicNexus supports local investigator workstations as well as self-hosted Linux
            enterprise deployments.
          </p>

          <div className="grid-2">
            <div className="panel">
              <h3>ForensicNexus Desktop (Workstation)</h3>
              <ul style={{ paddingLeft: "1.1rem", color: "var(--nexus-text-secondary)" }}>
                <li><strong>Primary Target:</strong> Windows 11 x64 (WebView2 runtime included)</li>
                <li><strong>Secondary Targets:</strong> Linux x64 (WebKitGTK 4.1) &amp; macOS (build-verified in CI)</li>
                <li><strong>Memory:</strong> 8 GB RAM minimum (16 GB+ recommended for large timelines)</li>
                <li><strong>Storage:</strong> 2 GB for application runtime + dedicated space for evidence copies</li>
                <li><strong>Optional Local AI:</strong> Ollama running locally on loopback</li>
              </ul>
            </div>

            <div className="panel">
              <h3>ForensicNexus Enterprise (Self-Hosted Server)</h3>
              <ul style={{ paddingLeft: "1.1rem", color: "var(--nexus-text-secondary)" }}>
                <li><strong>Operating System:</strong> Hardened Linux x64 (Ubuntu 24.04 LTS / Debian 12 / RHEL 9)</li>
                <li><strong>Database:</strong> PostgreSQL 16+ with <span className="mono">FORCE ROW LEVEL SECURITY</span></li>
                <li><strong>Evidence Vault:</strong> S3-compatible Object Lock storage (MinIO or AWS S3)</li>
                <li><strong>Authentication:</strong> OIDC Identity Provider with TLS 1.2+/1.3 reverse proxy</li>
                <li><strong>Workers:</strong> Isolated container runtime (<span className="mono">--network none</span>)</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
