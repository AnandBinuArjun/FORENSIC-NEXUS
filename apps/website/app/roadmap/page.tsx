import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Roadmap & Open Blockers",
  description:
    "Track remaining ForensicNexus engineering milestones, external forensic dataset validation, Windows Authenticode signing, and independent review gates.",
  alternates: { canonical: "/roadmap" },
};

const MILESTONES = [
  {
    priority: "P0",
    title: "Complete Clean-Machine Windows 11 Desktop Installer Validation",
    status: "In Progress",
    badge: "badge-alpha",
    detail: "Verify NSIS EXE & MSI installation, offline local backend launch, evidence ingestion, and signed report export on a clean Windows host.",
  },
  {
    priority: "P0",
    title: "Validate Volatility 3 & NIST CFReDS / Digital Corpora Reference Cases",
    status: "Blocked (Dataset)",
    badge: "badge-blocked",
    detail: "Execute reproducible external reference investigations beyond synthetic laboratory cases.",
  },
  {
    priority: "P0",
    title: "Full 100-Scenario Live Local AI Evaluation",
    status: "Pending Infra",
    badge: "badge-alpha",
    detail: "Run the prepared 100-scenario grounding, abstention, and prompt-injection evaluation suite on dedicated hardware.",
  },
  {
    priority: "P1",
    title: "Full Linux Enterprise Deployment with TLS, OIDC & Disaster Recovery",
    status: "Pending Infra",
    badge: "badge-alpha",
    detail: "Validate end-to-end backup, restore, S3 Object Lock compatibility, and upgrade rollback.",
  },
  {
    priority: "P1",
    title: "Windows Authenticode & macOS Code-Signing Certificates",
    status: "Blocked (Credentials)",
    badge: "badge-blocked",
    detail: "Required to eliminate OS SmartScreen/Gatekeeper warnings on public desktop installers.",
  },
  {
    priority: "P2",
    title: "Independent Forensic, Accessibility (WCAG 2.2 AA) & Security Review",
    status: "Pending Review",
    badge: "badge-blocked",
    detail: "Mandatory human review gate before any production release classification.",
  },
];

export default function RoadmapPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Roadmap", path: "/roadmap" },
        ])}
      />
      <section className="section">
        <div className="container">
          <p className="eyebrow">Engineering Milestones</p>
          <h1 className="page-title">Roadmap &amp; Open Blockers</h1>
          <p className="lead">
            Every remaining blocker between the current <span className="mono">v0.1.0-alpha</span>{" "}
            baseline and an independently reviewed production release is tracked transparently below.
          </p>

          <div className="grid-2">
            {MILESTONES.map((item) => (
              <div key={item.title} className="panel">
                <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.65rem" }}>
                  <span className="badge badge-info">{item.priority}</span>
                  <span className={`badge ${item.badge}`}>{item.status}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
