import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Alpha Tester Centre — Structured Testing Pathways",
  description:
    "Participate in structured ForensicNexus v0.1.0-alpha testing across Windows Desktop, Linux Enterprise deployment, forensic dataset validation, accessibility, and documentation.",
  alternates: { canonical: "/contribute/testing" },
};

const TRACKS = [
  {
    title: "Windows Desktop Testers",
    scope: "Clean Windows 11 x64 installation (EXE & MSI), SHA-256/SLSA verification, local backend launch, case creation, native dialog hashing, report export, and clean uninstallation.",
    link: "/docs/getting-started/verify-download",
    cta: "Verification Checklist →",
  },
  {
    title: "Linux Deployment Testers",
    scope: "PostgreSQL 16 FORCE RLS isolation, S3 Object Lock WORM retention, OIDC JWT verification, worker --network none isolation, and disaster recovery.",
    link: "/docs/deployment/enterprise",
    cta: "Enterprise Deployment Guide →",
  },
  {
    title: "Forensic & AI Researchers",
    scope: "Known-answer validation with authorised public/synthetic datasets (including Case 03 Volatility 3 memory forensics) and local Ollama grounding/abstention evaluation.",
    link: "/docs/contributing/forensic-research",
    cta: "Forensic Research Rules →",
  },
  {
    title: "Accessibility & UX Testers",
    scope: "Keyboard-only navigation, NVDA / VoiceOver screen-reader verification, focus indicators, high-contrast legibility, and mobile responsiveness across 320px–1920px.",
    link: "/help",
    cta: "Diagnostic & Support Guide →",
  },
];

export default function AlphaTestingPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Contribute", path: "/contribute" },
          { name: "Alpha Tester Centre", path: "/contribute/testing" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Contribute", href: "/contribute" },
              { label: "Alpha Tester Centre" },
            ]}
          />
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
            <span className="badge badge-alpha">v0.1.0-alpha Testing Programme</span>
            <span className="badge badge-info">Synthetic / Authorised Data Only</span>
          </div>
          <h1 className="page-title">Alpha Tester Centre</h1>
          <p className="lead" style={{ maxWidth: "68ch", marginBottom: "1.75rem" }}>
            Help validate ForensicNexus across real operating environments before Beta classification. Every testing
            report must follow strict evidence safety and responsible disclosure rules.
          </p>

          <div className="callout callout-warn" style={{ marginBottom: "2rem" }}>
            <strong>Mandatory Tester Safety Rules:</strong> Never upload real customer, employee, or sensitive case
            evidence into public GitHub issues or test runs. Redact hostnames, IPs, credentials, and tokens from
            diagnostic logs. Report unpatched security vulnerabilities privately via{" "}
            <a href={SITE.securityPolicyUrl} target="_blank" rel="noopener noreferrer">SECURITY.md</a>.
          </div>

          <div className="grid-2" style={{ marginBottom: "2.5rem" }}>
            {TRACKS.map((t) => (
              <div key={t.title} className="editorial-box" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <div>
                  <h2 style={{ margin: "0 0 0.5rem 0", fontSize: "1.2rem" }}>{t.title}</h2>
                  <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", lineHeight: 1.6, margin: "0 0 1rem 0" }}>{t.scope}</p>
                </div>
                <Link href={t.link} style={{ fontWeight: 600, fontSize: "0.9rem" }}>{t.cta}</Link>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <a href={SITE.issuesUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              Submit Test Report on GitHub ↗
            </a>
            <Link href="/download" className="btn btn-secondary">Download v0.1.0-alpha</Link>
            <Link href="/contribute" className="btn btn-secondary">← Back to Contribution Centre</Link>
          </div>
        </div>
      </section>
    </>
  );
}
