import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Laboratory Case Studies",
  description:
    "Reproducible synthetic laboratory DFIR investigations executed in ForensicNexus (Cases 01, 02, 04, 05) plus transparent disclosure of blocked Case 03 memory forensics.",
  alternates: { canonical: "/case-studies" },
};

const CASES = [
  {
    id: "Case 01",
    title: "Windows Endpoint Suspicious Execution (Synthetic Lab)",
    status: "Executed · Synthetic Lab",
    badge: "badge-supported",
    scope: "Synthetic Windows event & process execution fixtures (zero real customer data).",
    findings: "Verified SHA-256 intake, timeline reconstruction, entity graph correlation, and 5 signed report exports.",
    href: `${SITE.repoUrl}/blob/main/docs/case-studies/CASE_01_WINDOWS_ENDPOINT_LAB.md`,
  },
  {
    id: "Case 02",
    title: "Disk & File System Artefact Preservation (Synthetic Lab)",
    status: "Executed · Synthetic Lab",
    badge: "badge-supported",
    scope: "Synthetic disk/archive fixture testing hostile path-traversal rejection and read-only worker analysis.",
    findings: "Confirmed deterministic hashing, custody ledger entries, and isolated adapter output.",
    href: `${SITE.repoUrl}/blob/main/docs/case-studies/CASE_02_DISK_FORENSICS.md`,
  },
  {
    id: "Case 03",
    title: "Memory Forensics — Volatility 3 (Reference Dataset)",
    status: "Blocked · Pending External RAM Dump",
    badge: "badge-blocked",
    scope: "Requires authorised NIST CFReDS / Digital Corpora memory image, Volatility 3 binary, and OS symbol tables.",
    findings: "Not executed. Explicitly recorded as BLOCKED in validation-register.json (Gate G-09).",
    href: `${SITE.repoUrl}/blob/main/docs/case-studies/CASE_03_MEMORY_FORENSICS.md`,
  },
  {
    id: "Case 04",
    title: "Network & Email Indicator Correlation (Synthetic Lab)",
    status: "Executed · Synthetic Lab",
    badge: "badge-supported",
    scope: "Synthetic network flow and email header artefacts.",
    findings: "Validated cross-artefact IP/host linking in Entity Graph and signed report verification.",
    href: `${SITE.repoUrl}/blob/main/docs/case-studies/CASE_04_NETWORK_FORENSICS.md`,
  },
  {
    id: "Case 05",
    title: "Cloud IAM Privilege Escalation Triage (Synthetic Lab)",
    status: "Executed · Synthetic Lab",
    badge: "badge-supported",
    scope: "Synthetic AWS CloudTrail / IAM audit events.",
    findings: "Validated chronological IAM action reconstruction and citation-grounded local AI smoke test.",
    href: `${SITE.repoUrl}/blob/main/docs/case-studies/CASE_05_CLOUD_FORENSICS.md`,
  },
];

export default function CaseStudiesPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Case Studies", path: "/case-studies" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Case Studies" }]} />
          <p className="eyebrow">REPRODUCIBLE LABORATORY INVESTIGATIONS</p>
          <h1 className="page-title">Forensic Case Studies</h1>
          <p className="lead">
            All executed cases below use strictly synthetic laboratory data—never live customer or
            employee evidence. External reference dataset validation (NIST CFReDS / Digital Corpora)
            is tracked separately as pending.
          </p>

          <div className="grid-2">
            {CASES.map((c) => (
              <article key={c.id} className="editorial-box">
                <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.7rem" }}>
                  <span className="badge badge-info">{c.id}</span>
                  <span className={`badge ${c.badge}`}>{c.status}</span>
                </div>
                <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.18rem", margin: "0 0 0.5rem 0" }}>
                  {c.title}
                </h2>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", marginBottom: "0.5rem" }}>
                  <strong>Scope:</strong> {c.scope}
                </p>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", marginBottom: "1rem" }}>
                  <strong>Result:</strong> {c.findings}
                </p>
                <a href={c.href} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600 }}>
                  Read Full Case Record on GitHub →
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
