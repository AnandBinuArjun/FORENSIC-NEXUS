import type { Metadata } from "next";
import Link from "next/link";
import { ChecksumCopy } from "@/components/ChecksumCopy";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contribution Centre — Help Build Open-Source Digital Forensics",
  description:
    "Contribute to ForensicNexus under Apache-2.0: software engineering, digital forensic research, security auditing, documentation, accessibility, and reproducible testing.",
  alternates: { canonical: "/contribute" },
};

const PATHWAYS = [
  {
    title: "Software Engineering",
    desc: "FastAPI backend (Python 3.12), Next.js/TypeScript UI, and Tauri 2 / Rust desktop runtime.",
    href: "/docs/contributing/development-setup",
  },
  {
    title: "Digital Forensic Research",
    desc: "Known-answer parser validation using licensed, SHA-256-verified synthetic or public reference datasets.",
    href: "/docs/contributing/forensic-research",
  },
  {
    title: "Security Research",
    desc: "Private vulnerability disclosure, RLS boundary testing, worker sandboxing, and supply-chain verification.",
    href: "/docs/contributing/security",
  },
  {
    title: "Technical Documentation",
    desc: "Keep user guides, OpenAPI docs, and troubleshooting runbooks aligned with verified repository code.",
    href: "/docs/contributing/getting-started",
  },
  {
    title: "QA & Automated Testing",
    desc: "Expand pytest negative tests, Playwright browser E2E suites, and clean-machine Windows installer checks.",
    href: "/docs/contributing/development-setup",
  },
  {
    title: "Accessibility & UI/UX",
    desc: "Audit WCAG 2.2 AA compliance, keyboard navigation, high-contrast palettes, and screen-reader semantics.",
    href: "/docs",
  },
  {
    title: "Forensic Engine Integrations",
    desc: "Safe, allowlisted subprocess adapters (shell=False, read-only mounts) for external DFIR engines.",
    href: "/docs/developers/forensic-workers",
  },
  {
    title: "Community Support & Triage",
    desc: "Reproduce bug reports, refine issue templates, and guide new investigators in GitHub Discussions.",
    href: "/help",
  },
];

export default function ContributePage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Contribute", path: "/contribute" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Contribute" }]} />

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
            <span className="badge badge-verified">Apache-2.0 Open Source</span>
            <span className="badge badge-info">Mandatory AGENTS.md Guardrails</span>
          </div>

          <h1 className="page-title" style={{ maxWidth: "24ch" }}>
            Help build the future of open-source digital forensics.
          </h1>
          <p className="lead" style={{ maxWidth: "68ch", marginBottom: "2rem" }}>
            ForensicNexus is maintained in the open by {SITE.author.name} under the Apache-2.0 licence. Every
            contribution is held to evidence-first engineering standards: verifiable tests, read-only evidence
            handling, zero shell interpolation, and honest maturity disclosures.
          </p>

          <div style={{ marginBottom: "2.5rem" }}>
            <ChecksumCopy
              label="Clone, Install & Run Verification Suite"
              value={`git clone https://github.com/AnandBinuArjun/FORENSIC-NEXUS.git
cd FORENSIC-NEXUS
python -m pip install -r services/api/requirements.txt
python -m pytest -q
python tools/verify_readiness.py`}
            />
          </div>

          <h2 className="section-title">Contribution Pathways</h2>
          <div className="grid-4" style={{ marginBottom: "3rem" }}>
            {PATHWAYS.map((item) => (
              <Link key={item.title} href={item.href} className="editorial-box" style={{ textDecoration: "none" }}>
                <strong style={{ color: "var(--text-primary)", display: "block", marginBottom: "0.35rem" }}>
                  {item.title}
                </strong>
                <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
                  {item.desc}
                </p>
              </Link>
            ))}
          </div>

          <div className="grid-2" style={{ marginBottom: "2.5rem" }}>
            <div className="editorial-box">
              <p className="eyebrow">Non-Negotiable Rules</p>
              <h3 style={{ margin: "0 0 0.65rem 0" }}>Forensic &amp; Security Guardrails</h3>
              <ul style={{ margin: 0, paddingLeft: "1.15rem", color: "var(--text-secondary)", fontSize: "0.9rem", lineHeight: 1.6 }}>
                <li>Never commit live customer/employee evidence, private keys, or `.env` secrets.</li>
                <li>Never use `shell=True`, `dangerouslySetInnerHTML`, or `BYPASSRLS` in application code.</li>
                <li>Never mark skipped or unexecuted tests as passed, or fabricate benchmarks.</li>
                <li>Changes to custody cryptography, PostgreSQL RLS, auth, or AI egress require explicit human review.</li>
              </ul>
            </div>

            <div className="editorial-box">
              <p className="eyebrow">Security Disclosure</p>
              <h3 style={{ margin: "0 0 0.65rem 0" }}>Private Vulnerability Reporting</h3>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", lineHeight: 1.6, margin: "0 0 1rem 0" }}>
                Do not publish unpatched security vulnerabilities in public GitHub issues. Follow our coordinated
                disclosure procedure in <code>SECURITY.md</code> or email{" "}
                <a href={`mailto:${SITE.author.email}`}>{SITE.author.email}</a>.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
                <a href={SITE.securityPolicyUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                  Read SECURITY.md ↗
                </a>
                <a href={SITE.issuesUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                  Browse Open Issues ↗
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
