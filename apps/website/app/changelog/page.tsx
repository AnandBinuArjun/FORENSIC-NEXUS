import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { getReleasesManifest } from "@/lib/releases";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Release Changelog — Verified History & Limitations",
  description:
    "Chronological ForensicNexus release changelog derived from published GitHub Releases and verified repository milestones.",
  alternates: { canonical: "/changelog" },
};

export default function ChangelogPage() {
  const manifest = getReleasesManifest();
  const latest = manifest.releases[0];

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Changelog", path: "/changelog" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Changelog" }]} />
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
            <span className="badge badge-alpha">Current Release: {SITE.version}</span>
            <span className="badge badge-verified">SHA-256 · Sigstore · SLSA Verified</span>
          </div>
          <h1 className="page-title">Release Changelog</h1>
          <p className="lead" style={{ maxWidth: "68ch", marginBottom: "2rem" }}>
            Verified release history grounded in published GitHub Releases and repository commits. No future delivery
            dates are fabricated.
          </p>

          <article className="editorial-box" style={{ marginBottom: "1.5rem" }}>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
              <h2 style={{ margin: 0, fontSize: "1.4rem" }}>{latest?.release_tag ?? "v0.1.0-alpha"} — Initial Public Pre-Release Alpha</h2>
              <span className="mono" style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>
                Published: {latest?.published_at?.slice(0, 10) ?? "2026-12-11"} · Commit: {latest?.source_commit?.slice(0, 10) ?? "222430c849"}
              </span>
            </div>

            <h3 style={{ fontSize: "1rem", margin: "1rem 0 0.4rem 0" }}>New Features &amp; Verified Capabilities</h3>
            <ul style={{ color: "var(--text-secondary)", fontSize: "0.93rem", lineHeight: 1.65 }}>
              <li>Windows 11 x64 unsigned alpha installers (NSIS `.exe` and WiX `.msi`) with bundled SHA-256-verified Python backend sidecar.</li>
              <li>Cryptographic release verification: live binary SHA-256, Sigstore Cosign (`--require-sigstore`), and GitHub SLSA Build Provenance (`gh attestation verify`).</li>
              <li>OpenAPI-aligned Desktop Investigation Workstation (Case creation, native OS dialog SHA-256, evidence registration, analysis runs, UTC timeline `/events`, findings, custody `/audit`, and 5 signed report formats).</li>
              <li>Official Website redesigned in NEXUS Evidence Editorial 2.0 (pure white theme) with Documentation Centre, 27-endpoint API Reference, Guided Demo, Comparison Centre, Learning Academy, and Help Centre.</li>
            </ul>

            <h3 style={{ fontSize: "1rem", margin: "1rem 0 0.4rem 0" }}>Security Improvements</h3>
            <ul style={{ color: "var(--text-secondary)", fontSize: "0.93rem", lineHeight: 1.65 }}>
              <li>Bi-directional fail-closed manifest validation rejecting forged `CRYPTOGRAPHICALLY_VERIFIED` claims.</li>
              <li>Preserved exact raw CRLF bytes during Cosign signature verification (`_curl_get_bytes`).</li>
              <li>Pinned exact `playwright@1.66.0` and `@axe-core/playwright@4.14.1` in `apps/website/package-lock.json` (`0` high/critical npm audit vulnerabilities).</li>
              <li>Added automated cross-register validation auditor and evidence-driven Beta Readiness Engine.</li>
            </ul>

            <h3 style={{ fontSize: "1rem", margin: "1rem 0 0.4rem 0" }}>Known Limitations</h3>
            <ul style={{ color: "var(--text-secondary)", fontSize: "0.93rem", lineHeight: 1.65 }}>
              <li>Not production-ready (`Alpha` classification).</li>
              <li>Windows Authenticode EV code signing is not yet configured (SmartScreen warnings expected).</li>
              <li>Clean Windows 11 VM acceptance, Case 03 external memory forensics, full 100-scenario Ollama evaluation, Linux staging, and independent third-party review remain pending.</li>
            </ul>

            <div style={{ marginTop: "1.25rem", display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <Link href="/download" className="btn btn-primary">Download &amp; Verify</Link>
              <Link href="/trust" className="btn btn-secondary">Inspect Trust Centre</Link>
              <a href={`${SITE.repoUrl}/releases`} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                GitHub Releases ↗
              </a>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
