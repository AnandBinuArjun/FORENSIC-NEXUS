import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Knowledge Base & Documentation",
  description:
    "Canonical technical documentation for ForensicNexus: architecture, forensic methodology, chain of custody, AI governance, security, and GitHub Wiki.",
  alternates: { canonical: "/knowledge-base" },
};

const DOC_GUIDES = [
  {
    title: "Architecture & Evidence Schema",
    desc: "System boundaries, PostgreSQL RLS data model, S3 Object Lock vault, and worker isolation.",
    href: `${SITE.repoUrl}/blob/main/ARCHITECTURE.md`,
  },
  {
    title: "Forensic Methodology & Method Register",
    desc: "Evidence-first principles, read-only handling, and verified vs. experimental adapter matrix.",
    href: `${SITE.repoUrl}/blob/main/FORENSIC_METHODOLOGY.md`,
  },
  {
    title: "Chain of Custody Specification",
    desc: "Append-only custody ledger design, Ed25519 signing, and independent CLI report verification.",
    href: `${SITE.repoUrl}/blob/main/CHAIN_OF_CUSTODY.md`,
  },
  {
    title: "AI Governance & Guardrails",
    desc: "Local-first AI policy (`CLOUD_AI_ENABLED=false`), citation grounding, and abstention enforcement.",
    href: `${SITE.repoUrl}/blob/main/AI_GOVERNANCE.md`,
  },
  {
    title: "GitHub Wiki Knowledge Base",
    desc: "Structured onboarding, deployment runbooks, desktop guides, and troubleshooting references.",
    href: SITE.wikiUrl,
  },
  {
    title: "Supply-Chain & Release Verification",
    desc: "SBOM generation, Cosign keyless signing, provenance attestations, and fail-closed verification.",
    href: `${SITE.repoUrl}/blob/main/docs/security/GITHUB_ACTIONS_SECURITY.md`,
  },
];

export default function KnowledgeBasePage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Knowledge Base", path: "/knowledge-base" },
        ])}
      />
      <section className="section">
        <div className="container">
          <p className="eyebrow">Technical Documentation</p>
          <h1 className="page-title">Knowledge Base</h1>
          <p className="lead">
            All canonical engineering specifications live in the open-source repository and GitHub
            Wiki so documentation stays synchronised with verified source code.
          </p>

          <div className="grid-2" style={{ marginBottom: "2rem" }}>
            {DOC_GUIDES.map((guide) => (
              <div key={guide.title} className="panel">
                <h3>{guide.title}</h3>
                <p style={{ marginBottom: "0.9rem" }}>{guide.desc}</p>
                <a href={guide.href} target="_blank" rel="noopener noreferrer">
                  Read specification →
                </a>
              </div>
            ))}
          </div>

          <div className="cta-row">
            <Link href="/faq" className="btn btn-primary">
              Read Frequently Asked Questions
            </Link>
            <Link href="/download/verify" className="btn btn-secondary">
              Release Verification Guide
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
