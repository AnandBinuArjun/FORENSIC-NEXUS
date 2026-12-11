import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Trust Centre & Validation Register",
  description:
    "Sourced, dated validation evidence for ForensicNexus: PostgreSQL RLS, Object Lock, isolated sandboxing, desktop builds, AI evaluation, and open blockers.",
  alternates: { canonical: "/trust" },
};

const VALIDATION_ROWS = [
  {
    domain: "PostgreSQL Tenant Isolation (FORCE RLS)",
    status: "PASSED (CI)",
    badge: "badge-supported",
    source: "ForensicNexus CI Run 48873620954 (cddc682)",
    date: "2026-12-11",
    notes: "7/7 CI jobs passed on Linux PostgreSQL 16; independent review pending.",
  },
  {
    domain: "Evidence Immutability (Object Lock COMPLIANCE)",
    status: "PASSED (CI RustFS)",
    badge: "badge-supported",
    source: "ForensicNexus CI Run 48873620954 (cddc682)",
    date: "2026-12-11",
    notes: "Validated against RustFS in CI; live AWS S3 / MinIO staging tests pending.",
  },
  {
    domain: "Supply-Chain Security, SAST & SBOM",
    status: "PASSED (CI)",
    badge: "badge-supported",
    source: "Supply-Chain Security Run 48873620713 (cddc682)",
    date: "2026-12-11",
    notes: "CodeQL, Bandit, Gitleaks, pip-audit (0 CVEs), npm audit (0 CVEs), Trivy.",
  },
  {
    domain: "Windows 11 x64 Native Installers (NSIS & MSI)",
    status: "CI BUILT · UNSIGNED",
    badge: "badge-alpha",
    source: "Desktop CI Run 48873620607 (cddc682)",
    date: "2026-12-11",
    notes: "55.8 MB unsigned alpha artefact verified via verify_installer.py; clean-machine install & Authenticode signing pending.",
  },
  {
    domain: "Official Website Build, Headers & Manifest",
    status: "PASSED (CI)",
    badge: "badge-supported",
    source: "Website CI Run 48866665615 (344de77)",
    date: "2026-12-11",
    notes: "Next.js 16.5.1 static build, 0 npm audit vulnerabilities, allowlisted release manifest verified.",
  },
  {
    domain: "Local-First AI Grounding & Abstention",
    status: "PARTIAL (4-Scenario Smoke)",
    badge: "badge-experimental",
    source: "Live Lab Validation Run 48861702755",
    date: "2026-12-11",
    notes: "qwen2.5:3b 4-scenario smoke test passed; 100-scenario dataset v1.0.0 live evaluation pending.",
  },
  {
    domain: "Volatility 3 Reference Memory Forensics",
    status: "BLOCKED",
    badge: "badge-blocked",
    source: "validation-register.json (Gate G-09)",
    date: "2026-12-11",
    notes: "Requires authorised NIST CFReDS / Digital Corpora RAM dump and OS symbol tables.",
  },
  {
    domain: "Independent Forensic, Security & WCAG Audit",
    status: "PENDING HUMAN REVIEW",
    badge: "badge-blocked",
    source: "validation-register.json (Gates G-11, G-14)",
    date: "2026-12-11",
    notes: "Required prior to production release classification; never self-certified.",
  },
];

export default function TrustPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Trust Centre", path: "/trust" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Trust Centre" }]} />
          <p className="eyebrow">EVIDENCE-BASED TRANSPARENCY</p>
          <h1 className="page-title">ForensicNexus Trust Centre</h1>
          <p className="lead">
            Every validation status below is tied to a specific commit, CI run, or repository
            artefact. ForensicNexus never displays unverified compliance badges or fabricated
            certifications.
          </p>

          <div className="table-wrap" style={{ marginBottom: "2.25rem" }}>
            <table className="editorial-table">
              <thead>
                <tr>
                  <th>Control / Capability</th>
                  <th>Status</th>
                  <th>Evidence Source</th>
                  <th>Date</th>
                  <th>Scope &amp; Known Limitations</th>
                </tr>
              </thead>
              <tbody>
                {VALIDATION_ROWS.map((row) => (
                  <tr key={row.domain}>
                    <td><strong>{row.domain}</strong></td>
                    <td><span className={`badge ${row.badge}`}>{row.status}</span></td>
                    <td className="mono" style={{ fontSize: "0.8rem" }}>{row.source}</td>
                    <td className="mono" style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}>{row.date}</td>
                    <td>{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="cta-row">
            <a
              href={`${SITE.repoUrl}/blob/main/docs/validation/validation-register.json`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              Inspect validation-register.json
            </a>
            <Link href="/security" className="btn btn-secondary">
              Security Architecture
            </Link>
            <Link href="/roadmap" className="btn btn-secondary">
              Open Blockers &amp; Roadmap
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
