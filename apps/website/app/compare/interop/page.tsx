import type { Metadata } from "next";
import Link from "next/link";
import { ComparisonDisclaimer } from "@/components/comparison/ComparisonDisclaimer";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Competitor Migration & Tool Interoperability Guides",
  description:
    "How to pair or migrate workflows between ForensicNexus and Velociraptor, Autopsy, Plaso/Timesketch, KAPE, The Sleuth Kit, Volatility 3, Zeek, YARA, and Dissect.",
  alternates: { canonical: "/compare/interop" },
};

const GUIDES = [
  {
    title: "Velociraptor + ForensicNexus (Live Collection → Signed Custody)",
    role: "Interoperability Pattern",
    steps: "Collect targeted Windows/Linux/macOS triage ZIPs using Velociraptor offline or server collectors → Ingest into ForensicNexus for streaming SHA-256 preservation, Ed25519 custody logging, and signed reporting.",
  },
  {
    title: "Autopsy / The Sleuth Kit → ForensicNexus (Disk Recovery → Multi-Tenant Reporting)",
    role: "Migration & Pairing",
    steps: "Perform deep disk carving or file-system recovery in Autopsy → Export verified derived artefacts, CSV timelines, or case summaries → Preserve and sign final multi-examiner reports in ForensicNexus.",
  },
  {
    title: "Plaso + Timesketch ↔ ForensicNexus (Super-Timelines & Evidence Governance)",
    role: "Interoperability Pattern",
    steps: "Generate Plaso super-timelines for massive multi-host hunts in Timesketch → Anchor key evidentiary events, custody chains, and signed PDF/DOCX/JSON reports inside ForensicNexus.",
  },
  {
    title: "KAPE / FTK Imager → ForensicNexus (Rapid Windows Triage Intake)",
    role: "Acquisition Intake",
    steps: "Acquire targeted Windows EVTX/Registry artefacts with KAPE or disk images with FTK Imager → Hash and ingest read-only into ForensicNexus without modifying original acquisition bytes.",
  },
  {
    title: "Wireshark / Zeek / YARA / Dissect (Isolated Worker Pipeline)",
    role: "External Engine Ecosystem",
    steps: "Run specialised open-source parsers inside `--network none` read-only ForensicNexus worker containers so untrusted evidence never touches the host network.",
  },
];

export default function CompareInteropPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Compare", path: "/compare" },
          { name: "Migration & Interoperability", path: "/compare/interop" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Compare", href: "/compare" },
              { label: "Migration & Interoperability" },
            ]}
          />
          <p className="eyebrow">ECOSYSTEM INTEROPERABILITY &amp; MIGRATION</p>
          <h1 className="page-title">Tool Interoperability &amp; Migration Guides</h1>
          <p className="lead">
            Digital forensics investigations rarely rely on a single binary. ForensicNexus is
            designed to complement specialised acquisition tools and open-source forensic engines.
          </p>

          <div className="grid-2" style={{ marginBottom: "2.25rem" }}>
            {GUIDES.map((g) => (
              <article key={g.title} className="editorial-box">
                <span className="badge badge-info" style={{ marginBottom: "0.6rem" }}>{g.role}</span>
                <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.15rem", margin: "0 0 0.5rem 0" }}>
                  {g.title}
                </h2>
                <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.92rem" }}>
                  {g.steps}
                </p>
              </article>
            ))}
          </div>

          <div className="cta-row" style={{ marginBottom: "2rem" }}>
            <Link href="/compare/tco" className="btn btn-primary">Open TCO Calculator →</Link>
            <Link href="/compare/benchmarks" className="btn btn-secondary">Benchmark Centre</Link>
          </div>
          <ComparisonDisclaimer />
        </div>
      </section>
    </>
  );
}
