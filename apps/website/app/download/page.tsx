import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { formatBytes, getReleasesManifest } from "@/lib/releases";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Download ForensicNexus",
  description:
    "Official ForensicNexus download centre. Verify release availability, inspect cryptographic SHA-256 checksums and Sigstore signatures, or build from source.",
  alternates: { canonical: "/download" },
};

export default function DownloadPage() {
  const manifest = getReleasesManifest();

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Download", path: "/download" },
        ])}
      />

      <section className="section">
        <div className="container">
          <p className="eyebrow">Official Release Distribution</p>
          <h1 className="page-title">Download ForensicNexus</h1>
          <p className="lead">
            ForensicNexus publishes verified release artefacts exclusively through official GitHub
            Releases with SHA-256 manifests and Sigstore Cosign bundles. Temporary CI build
            artefacts are never linked as public downloads.
          </p>

          {manifest.published_release_count === 0 ? (
            <div className="panel-elevated" style={{ marginBottom: "2rem" }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", marginBottom: "0.85rem" }}>
                <span className="badge badge-alpha">NO PUBLISHED RELEASES YET</span>
                <span className="badge badge-info">Current Source: {SITE.version}</span>
              </div>
              <h2 className="section-title" style={{ fontSize: "1.3rem" }}>
                Public Installer Downloads Are Currently Unavailable
              </h2>
              <p style={{ color: "var(--nexus-text-secondary)", marginBottom: "1rem" }}>
                {manifest.status_note} Windows Authenticode and macOS Apple Developer code-signing
                certificates are not yet configured, and clean-machine installation validation is
                still being completed before the first public alpha release is published.
              </p>
              <p className="muted mono" style={{ fontSize: "0.8rem", marginBottom: "1.25rem" }}>
                Manifest synchronised: {manifest.synced_at_utc} · Repository: {manifest.repository}
              </p>
              <div className="cta-row">
                <a
                  href={`${SITE.repoUrl}/releases`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                >
                  Check GitHub Releases
                </a>
                <Link href="/download/verify" className="btn btn-secondary">
                  Verification Instructions
                </Link>
                <Link href="/system-requirements" className="btn btn-secondary">
                  System Requirements
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid-2" style={{ marginBottom: "2rem" }}>
              {manifest.releases.map((rel) => (
                <div key={rel.tag_name} className="panel">
                  <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.65rem" }}>
                    <span className="badge badge-verified">{rel.tag_name}</span>
                    <span className="badge badge-alpha">{rel.classification.toUpperCase()}</span>
                    {!rel.os_code_signed && (
                      <span className="badge badge-blocked">Unsigned OS Installer</span>
                    )}
                  </div>
                  <h3>{rel.name}</h3>
                  <p className="muted mono" style={{ fontSize: "0.8rem", marginBottom: "1rem" }}>
                    Published: {rel.published_at}
                  </p>
                  <ul style={{ paddingLeft: "1.1rem", margin: "0 0 1rem 0" }}>
                    {rel.assets.map((asset) => (
                      <li key={asset.name} style={{ marginBottom: "0.4rem" }}>
                        <a href={asset.download_url} rel="noopener noreferrer">
                          {asset.name}
                        </a>{" "}
                        <span className="muted mono">({formatBytes(asset.size_bytes)})</span>
                      </li>
                    ))}
                  </ul>
                  <a href={rel.html_url} target="_blank" rel="noopener noreferrer">
                    Inspect release notes on GitHub →
                  </a>
                </div>
              ))}
            </div>
          )}

          <h2 className="section-title">Build or Run From Source (Developers &amp; Evaluators)</h2>
          <p className="lead">
            While public installer binaries await release approval, engineers and DFIR evaluators can
            clone the Apache-2.0 source repository and run the laboratory stack directly.
          </p>
          <pre className="code-block">{`git clone https://github.com/AnandBinuArjun/FORENSIC-NEXUS.git
cd FORENSIC-NEXUS

# 1. Run backend API & unit/security verification
python -m pip install -r services/api/requirements.txt
python -m pytest -q

# 2. Run the authenticated NEXUS Web Studio (apps/web)
cd apps/web
npm ci
npm run build`}</pre>
        </div>
      </section>
    </>
  );
}
