import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Verify Downloads & Cryptographic Signatures",
  description:
    "How to verify ForensicNexus release artefacts using SHA-256 checksums, Sigstore Cosign bundles, GitHub Build Provenance attestations, and Authenticode status.",
  alternates: { canonical: "/download/verify" },
};

export default function VerifyDownloadPage() {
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
          <p className="eyebrow">Supply-Chain Integrity</p>
          <h1 className="page-title">Verify ForensicNexus Releases &amp; Signatures</h1>
          <p className="lead">
            Every published ForensicNexus release is accompanied by a SHA-256 checksum manifest,
            Sigstore keyless signature bundle, and GitHub Build Provenance attestation. Never run an
            installer without verifying its digest first.
          </p>

          <div className="notice-banner" style={{ marginBottom: "2rem" }}>
            <strong>Sigstore vs. OS Code Signing (Authenticode / Apple Notarisation):</strong>{" "}
            Sigstore Cosign proves that a release manifest was built by the official GitHub Actions
            workflow from the verified repository commit. It is <em>not</em> a substitute for
            Windows Authenticode or macOS Apple Developer notarisation. Unsigned alpha installers
            will trigger Windows SmartScreen warnings until an Authenticode certificate is
            configured.
          </div>

          <h2 className="section-title">1. Verify SHA-256 Checksum</h2>
          <pre className="code-block">{`# Windows (PowerShell)
Get-FileHash .\ForensicNexus-Setup-x64.exe -Algorithm SHA256
Get-Content .\SHA256SUMS-windows.txt

# Linux / macOS
sha256sum -c SHA256SUMS.txt`}</pre>

          <h2 className="section-title" style={{ marginTop: "2rem" }}>
            2. Verify Sigstore Cosign Signature Bundle
          </h2>
          <pre className="code-block">{`cosign verify-blob \\
  --bundle SHA256SUMS-windows.txt.sigstore.json \\
  --certificate-identity "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/.github/workflows/desktop-release.yml@refs/tags/v0.1.0-alpha.1" \\
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \\
  SHA256SUMS-windows.txt`}</pre>

          <h2 className="section-title" style={{ marginTop: "2rem" }}>
            3. Verify GitHub Build Provenance &amp; Release Verifier CLI
          </h2>
          <pre className="code-block">{`# Verify SLSA provenance attestation via GitHub CLI
gh attestation verify SHA256SUMS-windows.txt --repo AnandBinuArjun/FORENSIC-NEXUS

# Run ForensicNexus fail-closed release verifier
python tools/verify_release.py --help`}</pre>

          <div style={{ marginTop: "2rem" }}>
            <Link href="/download" className="btn btn-secondary">
              ← Back to Download Centre
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
