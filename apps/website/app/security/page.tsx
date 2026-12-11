import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Security Architecture & Supply-Chain Integrity",
  description:
    "ForensicNexus security controls: hostile-data handling, zero shell interpolation, PostgreSQL RLS, isolated forensic workers, supply-chain SBOMs, and Sigstore verification.",
  alternates: { canonical: "/security" },
};

const CONTROLS = [
  {
    title: "Hostile Evidence Handling",
    detail:
      "All ingested artefacts, filenames, and parser outputs are treated as untrusted hostile data. Archive path traversal (`..`) and symlinks are rejected; no shell interpolation (`shell=False` argument arrays only).",
  },
  {
    title: "Read-Only Originals & Worker Isolation",
    detail:
      "Original evidence is never mounted writable in forensic workers. Workers execute in unprivileged containers with `--network none`, dropped Linux capabilities, and SHA-256 verification before analysis.",
  },
  {
    title: "Authentication & Tenant Isolation",
    detail:
      "Strict PyJWT signature verification, AbortController session-race cancellation, non-member HTTP 404 masking, and PostgreSQL `FORCE ROW LEVEL SECURITY` with zero `BYPASSRLS` runtime grants.",
  },
  {
    title: "AI Safety Boundaries",
    detail:
      "`CLOUD_AI_ENABLED=false` by default. Local AI has zero write, execution, or approval permissions and enforces excerpt citation grounding plus abstention guardrails.",
  },
  {
    title: "Software Supply-Chain Security",
    detail:
      "SHA-pinned GitHub Actions, CodeQL, Bandit, Gitleaks, `pip-audit`, `npm audit`, CycloneDX SBOMs, Trivy container gates, Sigstore Cosign signing, and GitHub Build Provenance attestations.",
  },
  {
    title: "Vulnerability Disclosure",
    detail:
      "Report security issues responsibly via GitHub Security Advisories or directly to the maintainer (`anandbinuarjun@zohomail.eu`) as documented in `SECURITY.md`.",
  },
];

export default function SecurityPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Security", path: "/security" },
        ])}
      />
      <section className="section">
        <div className="container">
          <p className="eyebrow">Defence in Depth</p>
          <h1 className="page-title">Security Architecture</h1>
          <p className="lead">
            ForensicNexus assumes that evidence artefacts may be actively adversarial. Security
            boundaries are enforced across ingestion, storage, execution, APIs, desktop IPC, and
            release engineering.
          </p>

          <div className="grid-2" style={{ marginBottom: "2rem" }}>
            {CONTROLS.map((item) => (
              <div key={item.title} className="panel">
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="cta-row">
            <a
              href={SITE.securityPolicyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              Read SECURITY.md on GitHub
            </a>
            <Link href="/download/verify" className="btn btn-secondary">
              Release Verification Guide
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
