import type { Metadata } from "next";
import Link from "next/link";
import { ChecksumCopy } from "@/components/ChecksumCopy";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Help & Troubleshooting Centre",
  description:
    "Honest troubleshooting guidance for ForensicNexus Desktop alpha installers, local backend startup, SHA-256 verification, Ollama connectivity, and PostgreSQL RLS behaviour.",
  alternates: { canonical: "/help" },
};

const TROUBLESHOOTING_ITEMS = [
  {
    id: "smartscreen",
    category: "Windows Installer",
    symptom: "Windows Defender SmartScreen warns 'Windows protected your PC' on v0.1.0-alpha installer",
    cause:
      "v0.1.0-alpha Windows EXE/MSI installers are cryptographically attested via GitHub SLSA Provenance and Sigstore Cosign, but do not yet carry a paid Windows Authenticode EV certificate.",
    remediation: [
      "Do NOT blindly click 'Run anyway'. First verify the file's SHA-256 against SHA256SUMS-windows.txt.",
      "Run `gh attestation verify` against AnandBinuArjun/FORENSIC-NEXUS to confirm authentic CI provenance.",
      "Only proceed in a controlled evaluation or lab workstation after cryptographic verification passes.",
    ],
    command: {
      label: "Verify Installer Before Running",
      content: `Get-FileHash .\\ForensicNexus_0.1.0-1_x64-setup.exe -Algorithm SHA256
gh attestation verify .\\ForensicNexus_0.1.0-1_x64-setup.exe --repo AnandBinuArjun/FORENSIC-NEXUS`,
    },
  },
  {
    id: "backend-integrity",
    category: "Desktop Runtime",
    symptom: "Local Workstation mode refuses to launch backend with manifest/SHA-256 integrity error",
    cause:
      "The Rust RuntimeManager verifies every bundled file in backend-manifest.json before spawning the Python sidecar. Modified, missing, or antivirus-quarantined files fail closed by design.",
    remediation: [
      "Never disable manifest verification or replace individual binaries manually.",
      "Check Windows Security quarantine history for false-positive removals inside the installation directory.",
      "Re-download the verified installer from GitHub Releases and reinstall cleanly.",
    ],
  },
  {
    id: "sha256-mismatch",
    category: "Evidence Integrity",
    symptom: "Evidence verification or report verification fails with SHA-256 or Ed25519 signature mismatch",
    cause:
      "The file was modified, truncated during transfer, or verified against the wrong public key / manifest.",
    remediation: [
      "Treat the modified copy as compromised; do not overwrite the original preserved artefact.",
      "Re-acquire or restore from read-only WORM storage and re-run `tools/verify_report.py`.",
      "Record the discrepancy in the case custody ledger.",
    ],
  },
  {
    id: "ollama-local",
    category: "Local AI",
    symptom: "NEXUS Copilot reports local AI unavailable or abstains on a query",
    cause:
      "CLOUD_AI_ENABLED is false by default. Local AI requires a reachable local Ollama instance, and grounded evaluation intentionally abstains when cited evidence is absent.",
    remediation: [
      "Confirm Ollama is running locally on 127.0.0.1:11434 and the configured model is pulled.",
      "If the model abstains with 0 claims, verify that relevant evidence excerpts exist in the active case — abstention is an intentional safety control, not a crash.",
      "Never enable external cloud AI unless explicitly authorised for non-sensitive data.",
    ],
  },
  {
    id: "rls-404",
    category: "Enterprise PostgreSQL",
    symptom: "API returns 404 Not Found for an existing case ID",
    cause:
      "PostgreSQL FORCE ROW LEVEL SECURITY isolates tenants at the database layer and intentionally masks cross-tenant existence probes as 404 Not Found.",
    remediation: [
      "Confirm your authenticated OIDC session belongs to the owning tenant.",
      "Never grant BYPASSRLS to app_runtime or disable FORCE ROW LEVEL SECURITY to debug access.",
    ],
  },
];

export default function HelpPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Help & Troubleshooting", path: "/help" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Help & Troubleshooting" }]} />

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
            <span className="badge badge-info">Security-First Diagnostics</span>
            <span className="badge badge-alpha">v0.1.0-alpha</span>
          </div>

          <h1 className="page-title">Help &amp; Troubleshooting Centre</h1>
          <p className="lead" style={{ maxWidth: "68ch", marginBottom: "2rem" }}>
            Verified diagnostic steps for known installation, desktop runtime, evidence integrity, and enterprise
            configuration issues. We never recommend disabling TLS validation, signature checks, or tenant isolation
            to work around an error.
          </p>

          <div style={{ display: "grid", gap: "1.25rem", marginBottom: "2.5rem" }}>
            {TROUBLESHOOTING_ITEMS.map((item) => (
              <article key={item.id} id={item.id} className="editorial-box">
                <span className="badge badge-info" style={{ marginBottom: "0.5rem" }}>
                  {item.category}
                </span>
                <h2 style={{ margin: "0.25rem 0 0.5rem 0", fontSize: "1.2rem" }}>{item.symptom}</h2>
                <p style={{ margin: "0 0 0.75rem 0", color: "var(--text-secondary)", fontSize: "0.94rem" }}>
                  <strong>Root Cause:</strong> {item.cause}
                </p>
                <ul style={{ margin: "0 0 0.85rem 0", paddingLeft: "1.2rem", color: "var(--text-secondary)", fontSize: "0.92rem", lineHeight: 1.6 }}>
                  {item.remediation.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
                {item.command && (
                  <ChecksumCopy label={item.command.label} value={item.command.content} />
                )}
              </article>
            ))}
          </div>

          <div className="editorial-box" style={{ background: "var(--surface-soft)" }}>
            <h2 style={{ margin: "0 0 0.5rem 0", fontSize: "1.2rem" }}>Reporting a Bug or Security Vulnerability</h2>
            <p style={{ margin: "0 0 1rem 0", color: "var(--text-secondary)", fontSize: "0.93rem" }}>
              Remove all case evidence, personal data, and bearer tokens before sharing diagnostic logs. For security
              vulnerabilities, follow our private disclosure policy in <code>SECURITY.md</code> rather than opening a
              public issue.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
              <a href={SITE.issuesUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                Open GitHub Issue ↗
              </a>
              <a href={SITE.securityPolicyUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                Security Disclosure Policy ↗
              </a>
              <Link href="/docs" className="btn btn-secondary">
                Documentation Centre
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
