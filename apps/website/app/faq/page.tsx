import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema, buildFaqSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Frequently Asked Questions (FAQ)",
  description:
    "Direct, technically accurate answers about ForensicNexus: licensing, chain of custody, local-first AI boundaries, desktop availability, and production readiness.",
  alternates: { canonical: "/faq" },
};

const FAQ_ITEMS = [
  {
    question: "What is ForensicNexus?",
    answer:
      "ForensicNexus (NEXUS — Evidence Intelligence Studio) is a free, open-source, evidence-first Digital Forensics and Incident Response (DFIR) platform licensed under Apache-2.0. It combines immutable evidence preservation, cryptographic chain of custody, timeline and entity-graph analysis, signed report exports, and optional local-first AI assistance.",
  },
  {
    question: "Is ForensicNexus ready for production or courtroom use today?",
    answer:
      "No. ForensicNexus is currently classified as v0.1.0-alpha (Not Production-Ready). Independent third-party forensic and security review, external reference dataset validation (such as Volatility 3 on NIST CFReDS), and OS installer code signing remain pending. ForensicNexus does not claim forensic accreditation or automatic legal admissibility.",
  },
  {
    question: "Does ForensicNexus send forensic evidence to cloud AI providers?",
    answer:
      "No. External cloud AI is disabled by default (CLOUD_AI_ENABLED=false). Optional AI assistance runs locally (for example via self-hosted Ollama) with citation grounding, abstention guardrails, and zero write, execution, or approval permissions.",
  },
  {
    question: "Why are desktop installers not yet available for direct download?",
    answer:
      "ForensicNexus enforces a strict release policy: temporary GitHub Actions CI artefacts are never published as public downloads. Public installers will appear on the Download page only after clean-machine Windows validation and an official GitHub Release with SHA-256 checksums and Sigstore provenance.",
  },
  {
    question: "How does ForensicNexus protect multi-tenant investigation data?",
    answer:
      "In Enterprise mode, ForensicNexus enforces PostgreSQL FORCE ROW LEVEL SECURITY across tenant-scoped tables, never grants BYPASSRLS to runtime database roles, masks non-member resources with HTTP 404, and supports S3-compatible Object Lock (WORM) evidence preservation.",
  },
  {
    question: "Who created and maintains ForensicNexus?",
    answer:
      "ForensicNexus is created and maintained by Anand Binu Arjun (https://abarjun.online, anandbinuarjun@zohomail.eu) under the Apache-2.0 open-source licence.",
  },
];

export default function FaqPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "FAQ", path: "/faq" },
        ])}
      />
      <JsonLd data={buildFaqSchema(FAQ_ITEMS)} />

      <section className="section">
        <div className="container">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "FAQ" }]} />
          <p className="eyebrow">DIRECT ANSWERS</p>
          <h1 className="page-title">Frequently Asked Questions</h1>
          <p className="lead">
            Concise, verifiable answers about ForensicNexus architecture, security posture, AI
            boundaries, and release status.
          </p>

          <div>
            {FAQ_ITEMS.map((item, idx) => (
              <details key={item.question} className="faq-item" open={idx === 0}>
                <summary>
                  <span>{item.question}</span>
                  <span aria-hidden="true" className="mono" style={{ color: "var(--brand)" }}>+</span>
                </summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
