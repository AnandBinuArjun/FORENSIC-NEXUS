import type { Metadata } from "next";
import Link from "next/link";
import { ChecksumCopy } from "@/components/ChecksumCopy";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { formatBytes, getLatestRelease, getReleasesManifest } from "@/lib/releases";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Download ForensicNexus",
  description:
    "Official ForensicNexus download centre. Download verified Windows x64 alpha installers, inspect SHA-256 checksums, Sigstore bundles, SLSA provenance, or build from source.",
  alternates: { canonical: "/download" },
};

export default function DownloadPage() {
  const manifest = getReleasesManifest();
  const latest = getLatestRelease();

  const installers = latest?.assets.filter((a) => a.artifact_type === "installer") ?? [];
  const integrityFiles =
    latest?.assets.filter((a) =>
      ["checksum", "signature", "provenance", "manifest", "sbom"].includes(a.artifact_type)
    ) ?? [];
  const primaryExe = installers.find((a) => a.name.toLowerCase().endsWith(".exe")) ?? installers[0];

  const platformRows = [
    {
      os: "Windows 11",
      arch: "x64",
      formats: installers.length > 0 ? installers.map((i) => i.name).join(", ") : "NSIS (.exe), WiX (.msi)",
      signing: "Unsigned Alpha (OS Authenticode pending; Sigstore bundle included)",
      status: installers.length > 0 ? `Published (${latest?.release_tag})` : "Awaiting Release Approval",
      badge: installers.length > 0 ? "badge-supported" : "badge-alpha",
    },
    {
      os: "Linux (Ubuntu / Debian)",
      arch: "x64",
      formats: "Source / Docker Compose (native .deb/.AppImage not yet published)",
      signing: "Source & CI Verified",
      status: "Build From Source Only",
      badge: "badge-info",
    },
    {
      os: "macOS",
      arch: "Apple Silicon / x64",
      formats: "Source only (.dmg notarisation pending)",
      signing: "Apple Developer ID pending",
      status: "Build From Source Only",
      badge: "badge-alpha",
    },
  ];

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
          <p className="eyebrow">OFFICIAL RELEASE CENTRE · SCHEMA v{manifest.schema_version}</p>
          <h1 className="page-title">Download ForensicNexus</h1>
          <p className="lead">
            Public downloads are served exclusively from approved GitHub Releases on allowlisted
            GitHub hosts with bound SHA-256 checksums, Sigstore bundles, and SLSA provenance
            attestations. Temporary CI build artefacts are never distributed here.
          </p>

          {latest ? (
            <div className="editorial-box" style={{ marginBottom: "2.25rem", borderLeft: "4px solid var(--brand)" }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
                <span className="badge badge-supported">{latest.release_tag}</span>
                <span className="badge badge-alpha">{latest.release_channel.toUpperCase()} PRE-RELEASE</span>
                <span className="badge badge-info">OS Code Signing: Unsigned Alpha</span>
                <span className="badge badge-info">Manifest: {latest.verification_status}</span>
              </div>
              <h2 className="section-title" style={{ fontSize: "1.55rem", marginBottom: "0.45rem" }}>
                {latest.name}
              </h2>
              <p className="mono" style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "1.25rem" }}>
                Published: {latest.published_at} · Synced: {manifest.synced_at_utc} · Repository: {manifest.repository}
              </p>

              <h3 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.12rem", margin: "0 0 0.75rem 0" }}>
                1. Primary Windows 11 x64 Installers
              </h3>
              <div className="table-wrap" style={{ marginBottom: "1.75rem" }}>
                <table className="editorial-table">
                  <thead>
                    <tr>
                      <th>Installer</th>
                      <th>Size</th>
                      <th>SHA-256 Digest</th>
                      <th>Signing Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {installers.map((asset) => (
                      <tr key={asset.name}>
                        <td><strong>{asset.name}</strong></td>
                        <td className="mono" style={{ whiteSpace: "nowrap" }}>{formatBytes(asset.size_bytes)}</td>
                        <td className="mono" style={{ fontSize: "0.74rem", wordBreak: "break-all" }}>
                          {asset.sha256 ?? "Unavailable"}
                        </td>
                        <td><span className="badge badge-alpha">{asset.os_code_signing_status}</span></td>
                        <td>
                          <a href={asset.download_url} rel="noopener noreferrer" className="btn btn-primary" style={{ minHeight: "36px", padding: "0.35rem 0.85rem", fontSize: "0.84rem" }}>
                            Download
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <h3 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.12rem", margin: "0 0 0.75rem 0" }}>
                2. Checksums, Sigstore Signatures, Provenance &amp; Runtime Manifest
              </h3>
              <div className="table-wrap" style={{ marginBottom: "1.5rem" }}>
                <table className="editorial-table">
                  <thead>
                    <tr>
                      <th>Verification Artefact</th>
                      <th>Type</th>
                      <th>Size</th>
                      <th>Download</th>
                    </tr>
                  </thead>
                  <tbody>
                    {integrityFiles.map((asset) => (
                      <tr key={asset.name}>
                        <td className="mono" style={{ fontSize: "0.84rem" }}>{asset.name}</td>
                        <td><span className="badge badge-info">{asset.artifact_type}</span></td>
                        <td className="mono">{formatBytes(asset.size_bytes)}</td>
                        <td>
                          <a href={asset.download_url} rel="noopener noreferrer">Download →</a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="callout" style={{ marginBottom: "1.25rem" }}>
                <strong>Known Alpha Limitations:</strong>
                <ul style={{ margin: "0.45rem 0 0 0", paddingLeft: "1.2rem" }}>
                  {latest.known_limitations.map((lim) => (
                    <li key={lim}>{lim}</li>
                  ))}
                </ul>
              </div>

              <div className="cta-row">
                <a href={latest.html_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                  View Release on GitHub →
                </a>
                <Link href="/download/verify" className="btn btn-primary">
                  Verification Commands →
                </Link>
              </div>
            </div>
          ) : (
            <div className="callout" style={{ marginBottom: "2.25rem" }}>
              <strong>Release Availability ({manifest.distribution_status}):</strong> {manifest.status_note}
            </div>
          )}

          <h2 className="section-title" style={{ fontSize: "1.55rem" }}>
            Platform Availability Matrix
          </h2>
          <div className="table-wrap" style={{ marginBottom: "2.5rem" }}>
            <table className="editorial-table">
              <thead>
                <tr>
                  <th>Platform</th>
                  <th>Architecture</th>
                  <th>Available Package / Source</th>
                  <th>Signing Posture</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {platformRows.map((row) => (
                  <tr key={row.os}>
                    <td><strong>{row.os}</strong></td>
                    <td className="mono">{row.arch}</td>
                    <td style={{ fontSize: "0.88rem" }}>{row.formats}</td>
                    <td style={{ fontSize: "0.88rem" }}>{row.signing}</td>
                    <td><span className={`badge ${row.badge}`}>{row.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid-2">
            <div>
              <h2 className="section-title" style={{ fontSize: "1.45rem" }}>
                Verify Windows Installer Checksum
              </h2>
              <p style={{ color: "var(--text-secondary)", marginBottom: "1rem" }}>
                Compare the downloaded file SHA-256 against the published{" "}
                <span className="mono">SHA256SUMS-windows.txt</span> before running the installer.
              </p>
              <ChecksumCopy
                label="Windows PowerShell SHA-256 Verification"
                value={`Get-FileHash .\\${primaryExe?.name ?? "ForensicNexus_0.1.0-1_x64-setup.exe"} -Algorithm SHA256
Get-Content .\\SHA256SUMS-windows.txt`}
              />
            </div>

            <div>
              <h2 className="section-title" style={{ fontSize: "1.45rem" }}>
                Build From Source (Linux / macOS / Developers)
              </h2>
              <p style={{ color: "var(--text-secondary)", marginBottom: "1rem" }}>
                Native Linux and macOS installer packages are not yet published. Clone the
                Apache-2.0 source repository to evaluate or self-host on Linux or macOS.
              </p>
              <ChecksumCopy
                label="Source Clone & Verification"
                value={`git clone https://github.com/AnandBinuArjun/FORENSIC-NEXUS.git
cd FORENSIC-NEXUS
python -m pip install -r services/api/requirements.txt
python -m pytest -q`}
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
