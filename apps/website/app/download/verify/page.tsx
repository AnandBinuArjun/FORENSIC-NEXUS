import type { Metadata } from "next";
import Link from "next/link";
import { ChecksumCopy } from "@/components/ChecksumCopy";
import { ChecksumVerifier } from "@/components/ChecksumVerifier";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { getLatestRelease } from "@/lib/releases";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Verify Downloads & Cryptographic Signatures",
  description:
    "Verify ForensicNexus release artefacts using exact SHA-256 checksums, Sigstore Cosign bundles, and GitHub CLI SLSA Build Provenance attestations.",
  alternates: { canonical: "/download/verify" },
};

export default function VerifyDownloadPage() {
  const latest = getLatestRelease();
  const exe =
    latest?.assets.find((a) => a.name.toLowerCase().endsWith(".exe"))?.name ??
    "ForensicNexus_0.1.0-1_x64-setup.exe";
  const msi =
    latest?.assets.find((a) => a.name.toLowerCase().endsWith(".msi"))?.name ??
    "ForensicNexus_0.1.0-1_x64_en-US.msi";
  const checksumFile =
    latest?.assets.find((a) => a.artifact_type === "checksum")?.name ?? "SHA256SUMS-windows.txt";
  const sigBundle =
    latest?.assets.find((a) => a.artifact_type === "signature")?.name ??
    "SHA256SUMS-windows.txt.sigstore.json";
  const signingIdentity =
    latest?.signing_identity ??
    "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/.github/workflows/desktop-release.yml@refs/heads/main";
  const oidcIssuer = latest?.oidc_issuer ?? "https://token.actions.githubusercontent.com";

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Download", path: "/download" },
          { name: "Verify", path: "/download/verify" },
        ])}
      />

      <section className="section">
        <div className="container">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Download", href: "/download" },
              { label: "Verify" },
            ]}
          />
          <p className="eyebrow">SUPPLY-CHAIN VERIFICATION · {latest?.release_tag ?? "v0.1.0-alpha"}</p>
          <h1 className="page-title">Verify ForensicNexus Releases &amp; Signatures</h1>
          <p className="lead">
            All commands below are generated directly from the active release manifest so filenames,
            signing identities, and OIDC issuers match the published GitHub Release.
          </p>

          <div className="callout" style={{ marginBottom: "2rem" }}>
            <strong>Sigstore vs. Windows Authenticode:</strong> Sigstore Cosign and GitHub Build
            Provenance prove that the artefact was built by the official GitHub Actions workflow from
            the repository. They do <em>not</em> replace Windows Authenticode or Apple Developer
            notarisation. Never bypass OS warnings blindly—verify cryptographic hashes and
            provenance first.
          </div>

          <div style={{ display: "grid", gap: "1.75rem", marginBottom: "2rem" }}>
            <div>
              <h2 className="section-title" style={{ fontSize: "1.45rem" }}>
                1. Verify SHA-256 Checksums (PowerShell / Linux / macOS)
              </h2>
              <ChecksumCopy
                label="Windows PowerShell"
                value={`Get-FileHash .\\${exe} -Algorithm SHA256
Get-FileHash .\\${msi} -Algorithm SHA256
Get-Content .\\${checksumFile}`}
              />
              <div style={{ marginTop: "1rem" }}>
                <ChecksumCopy
                  label="Linux / macOS Shell"
                  value={`sha256sum -c ${checksumFile}
# macOS alternative:
shasum -a 256 -c ${checksumFile}`}
                />
              </div>
            </div>

            <div>
              <h2 className="section-title" style={{ fontSize: "1.45rem" }}>
                2. Verify Sigstore Cosign Signature Bundle
              </h2>
              <ChecksumCopy
                label="Cosign Blob Verification"
                value={`cosign verify-blob \\
  --bundle ${sigBundle} \\
  --certificate-identity "${signingIdentity}" \\
  --certificate-oidc-issuer "${oidcIssuer}" \\
  ${checksumFile}`}
              />
            </div>

            <div>
              <h2 className="section-title" style={{ fontSize: "1.45rem" }}>
                3. Verify GitHub SLSA Build Provenance Attestation
              </h2>
              <ChecksumCopy
                label="GitHub CLI Attestation Verification"
                value={`gh attestation verify .\\${exe} --repo AnandBinuArjun/FORENSIC-NEXUS
gh attestation verify .\\${msi} --repo AnandBinuArjun/FORENSIC-NEXUS
gh attestation verify .\\${checksumFile} --repo AnandBinuArjun/FORENSIC-NEXUS`}
              />
            </div>
          </div>

          <ChecksumVerifier />

          <div style={{ marginTop: "1.75rem" }}>
            <Link href="/download" className="btn btn-secondary">
              ← Back to Download Centre
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
