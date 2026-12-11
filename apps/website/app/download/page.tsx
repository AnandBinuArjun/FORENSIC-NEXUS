import type { Metadata } from "next";
import Link from "next/link";
import { ChecksumCopy } from "@/components/ChecksumCopy";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { formatBytes, getReleasesManifest } from "@/lib/releases";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Download ForensicNexus",
  description:
    "Official ForensicNexus download centre. Inspect platform availability for Windows, Linux, and macOS, SHA-256 checksums, Sigstore verification, and source installation.",
  alternates: { canonical: "/download" },
};

const PLATFORM_ROWS = [
  {
    os: "Windows 11",
    arch: "x64",
    formats: "NSIS (.exe), WiX (.msi)",
    signing: "Unsigned Alpha (Authenticode pending)",
    status: "CI-Verified · Awaiting Release Approval",
    badge: "badge-alpha",
  },
  {
    os: "Linux (Ubuntu / Debian)",
    arch: "x64",
    formats: "Source / Docker Compose / .deb (planned)",
    signing: "Sigstore Cosign (Release Workflow)",
    status: "Source & Self-Hosted Available",
    badge: "badge-info",
  },
  {
    os: "macOS",
    arch: "Apple Silicon / x64",
    formats: "Source / .dmg (Notarisation pending)",
    signing: "Apple Developer ID pending",
    status: "Rust Compile Check Verified in CI",
    badge: "badge-alpha",
  },
];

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
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Download" }]} />
          <p className="eyebrow">OFFICIAL RELEASE CENTRE</p>
          <h1 className="page-title">Download ForensicNexus</h1>
          <p className="lead">
            Public downloads are served exclusively from approved GitHub Releases with SHA-256
            checksums and Sigstore provenance bundles. Temporary CI build artefacts are never
            distributed here.
          </p>

          <div className="callout" style={{ marginBottom: "2.25rem" }}>
            <strong>Release Availability ({manifest.distribution_status}):</strong>{" "}
            {manifest.status_note} Synchronised{" "}
            <span className="mono">{manifest.synced_at_utc}</span> against{" "}
            <span className="mono">{manifest.repository}</span>.
          </div>

          <h2 className="section-title" style={{ fontSize: "1.6rem" }}>
            Platform Matrix ({SITE.version})
          </h2>
          <div className="table-wrap" style={{ marginBottom: "2.5rem" }}>
            <table className="editorial-table">
              <thead>
                <tr>
                  <th>Platform</th>
                  <th>Architecture</th>
                  <th>Installer / Format</th>
                  <th>Signing Posture</th>
                  <th>Availability</th>
                </tr>
              </thead>
              <tbody>
                {PLATFORM_ROWS.map((row) => (
                  <tr key={row.os}>
                    <td><strong>{row.os}</strong></td>
                    <td className="mono">{row.arch}</td>
                    <td>{row.formats}</td>
                    <td>{row.signing}</td>
                    <td>
                      <span className={`badge ${row.badge}`}>{row.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {manifest.published_release_count > 0 && (
            <div style={{ marginBottom: "2.5rem" }}>
              <h2 className="section-title" style={{ fontSize: "1.6rem" }}>
                Published GitHub Releases
              </h2>
              <div className="grid-2">
                {manifest.releases.map((rel) => (
                  <div key={rel.tag_name} className="editorial-box">
                    <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.6rem" }}>
                      <span className="badge badge-supported">{rel.tag_name}</span>
                      <span className="badge badge-alpha">{rel.classification.toUpperCase()}</span>
                    </div>
                    <h3 style={{ margin: "0 0 0.5rem 0" }}>{rel.name}</h3>
                    <ul style={{ paddingLeft: "1.1rem", margin: "0 0 1rem 0" }}>
                      {rel.assets.map((asset) => (
                        <li key={asset.name}>
                          <a href={asset.download_url} rel="noopener noreferrer">{asset.name}</a>{" "}
                          <span className="mono">({formatBytes(asset.size_bytes)})</span>
                        </li>
                      ))}
                    </ul>
                    <a href={rel.html_url} target="_blank" rel="noopener noreferrer">
                      Release Notes on GitHub →
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid-2" style={{ marginBottom: "2rem" }}>
            <div>
              <h2 className="section-title" style={{ fontSize: "1.5rem" }}>
                Build or Evaluate From Source
              </h2>
              <p style={{ color: "var(--text-secondary)", marginBottom: "1rem" }}>
                Clone the Apache-2.0 repository to run backend verification, the NEXUS web studio,
                or local desktop checks directly.
              </p>
              <ChecksumCopy
                label="Source Clone & Verification Commands"
                value={`git clone https://github.com/AnandBinuArjun/FORENSIC-NEXUS.git
cd FORENSIC-NEXUS
python -m pip install -r services/api/requirements.txt
python -m pytest -q`}
              />
            </div>

            <div>
              <h2 className="section-title" style={{ fontSize: "1.5rem" }}>
                Verify Checksums &amp; Signatures
              </h2>
              <p style={{ color: "var(--text-secondary)", marginBottom: "1rem" }}>
                Always verify SHA-256 digests and Sigstore Cosign bundles before executing any
                published release artefact.
              </p>
              <ChecksumCopy
                label="Windows PowerShell SHA-256 Verification"
                value={`Get-FileHash .\\ForensicNexus_0.1.0-1_x64-setup.exe -Algorithm SHA256
Get-Content .\\SHA256SUMS-windows.txt`}
              />
              <div className="cta-row" style={{ marginTop: "1rem" }}>
                <Link href="/download/verify" className="btn btn-secondary">
                  Full Verification Guide →
                </Link>
                <Link href="/system-requirements" className="btn btn-secondary">
                  System Requirements
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
