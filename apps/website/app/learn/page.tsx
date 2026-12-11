import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Learning Academy — DFIR Pathways & Synthetic Forensic Labs",
  description:
    "Structured Digital Forensics & Incident Response learning pathways and Apache-2.0 synthetic laboratory exercises for investigators, students, administrators, and developers.",
  alternates: { canonical: "/learn" },
};

const PATHWAYS = [
  {
    id: "dfir-fundamentals",
    level: "Track 01 · Beginner",
    title: "Digital Forensics Fundamentals",
    duration: "2–3 hours",
    outcomes: [
      "Understand cryptographic hashing (SHA-256) and read-only evidence preservation.",
      "Trace append-only Ed25519 chain-of-custody entries.",
      "Distinguish verified forensic facts from AI-assisted hypotheses.",
    ],
    startHref: "/docs/user-guide/evidence-vault",
  },
  {
    id: "investigator-track",
    level: "Track 02 · Practical",
    title: "ForensicNexus Investigator Workflow",
    duration: "3–4 hours",
    outcomes: [
      "Verify installer checksums and SLSA provenance before launch.",
      "Ingest synthetic artefacts, build timelines, and inspect entity relationships.",
      "Export and offline-verify Ed25519-signed forensic reports.",
    ],
    startHref: "/docs/getting-started/first-investigation",
  },
  {
    id: "incident-response",
    level: "Track 03 · Intermediate",
    title: "Incident Response & Cross-Artefact Triage",
    duration: "3 hours",
    outcomes: [
      "Correlate synthetic host, network, and cloud audit logs on a unified timeline.",
      "Pair ForensicNexus with Velociraptor, Plaso, and Volatility 3 outputs.",
      "Evaluate local-first AI grounding and abstention behaviour with Ollama.",
    ],
    startHref: "/compare/interop",
  },
  {
    id: "enterprise-admin",
    level: "Track 04 · Operations",
    title: "Enterprise DFIR Platform Administration",
    duration: "3 hours",
    outcomes: [
      "Configure PostgreSQL FORCE ROW LEVEL SECURITY and verify 404 tenant masking.",
      "Configure S3 Object Lock WORM storage and OIDC authentication.",
      "Audit GitHub Actions supply-chain controls and release verification.",
    ],
    startHref: "/docs/deployment/enterprise",
  },
  {
    id: "developer-track",
    level: "Track 05 · Engineering",
    title: "ForensicNexus Developer & Contributor",
    duration: "4 hours",
    outcomes: [
      "Navigate FastAPI (services/api), Rust/Tauri IPC (apps/desktop), and Next.js.",
      "Write safe forensic parsers without shell=True or archive traversal risks.",
      "Execute automated pytest, typecheck, and security regression suites.",
    ],
    startHref: "/docs/contributing/getting-started",
  },
];

const LAB_EXERCISES = [
  {
    id: "Case 01",
    title: "Synthetic Windows Workstation Compromise",
    status: "SYNTHETIC LAB VALIDATED",
    badgeClass: "badge-verified",
    scope: "Synthetic artefacts exercising intake hashing, custody logging, timeline correlation, and signed report generation.",
  },
  {
    id: "Case 02",
    title: "Synthetic Network & PCAP Triage",
    status: "SYNTHETIC LAB VALIDATED",
    badgeClass: "badge-verified",
    scope: "Packet capture metadata triage and entity graph extraction using controlled lab fixtures.",
  },
  {
    id: "Case 03",
    title: "External Disk & Full Memory Image Benchmark",
    status: "BLOCKED (HOST / EXTERNAL MEDIA)",
    badgeClass: "badge-warn",
    scope: "Requires real-world licensed/external forensic images and full Sleuth Kit / Volatility 3 host validation. Explicitly kept BLOCKED until executed.",
  },
  {
    id: "Case 04",
    title: "Synthetic Cloud & Identity Audit Trail",
    status: "SYNTHETIC LAB VALIDATED",
    badgeClass: "badge-verified",
    scope: "Multi-event cloud audit ingestion, chronological timeline reconstruction, and findings linking.",
  },
  {
    id: "Case 05",
    title: "Local AI Grounding & Abstention Evaluation (Q1–Q4)",
    status: "LAB SMOKE-TESTED (LOCAL OLLAMA)",
    badgeClass: "badge-info",
    scope: "Verifies citation grounding on present evidence and mandatory abstention when queried evidence is absent.",
  },
];

export default function LearnPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Learning Academy", path: "/learn" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Learning Academy" }]} />

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
            <span className="badge badge-alpha">Apache-2.0 Open Curriculum</span>
            <span className="badge badge-info">Synthetic Laboratory Fixtures Only</span>
          </div>

          <h1 className="page-title">ForensicNexus Learning Academy</h1>
          <p className="lead" style={{ maxWidth: "68ch", marginBottom: "2rem" }}>
            Structured, reproducible Digital Forensics &amp; Incident Response pathways built around real repository
            controls and Apache-2.0 synthetic laboratory exercises. No fabricated customer data or unauthorised
            targets are ever used.
          </p>

          <h2 className="section-title">Learning Pathways</h2>
          <div className="grid-2" style={{ marginBottom: "3rem" }}>
            {PATHWAYS.map((track) => (
              <article key={track.id} className="editorial-box" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.45rem" }}>
                    <span className="eyebrow" style={{ margin: 0 }}>{track.level}</span>
                    <span className="badge badge-info">{track.duration}</span>
                  </div>
                  <h3 style={{ margin: "0 0 0.65rem 0", fontSize: "1.15rem" }}>{track.title}</h3>
                  <ul style={{ margin: "0 0 1rem 0", paddingLeft: "1.15rem", color: "var(--text-secondary)", fontSize: "0.9rem", lineHeight: 1.55 }}>
                    {track.outcomes.map((o) => (
                      <li key={o}>{o}</li>
                    ))}
                  </ul>
                </div>
                <Link href={track.startHref} style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                  Begin Pathway →
                </Link>
              </article>
            ))}
          </div>

          <h2 className="section-title">Laboratory Exercise Status (Cases 01–05)</h2>
          <p style={{ color: "var(--text-secondary)", marginBottom: "1.25rem", maxWidth: "68ch" }}>
            Consistent with our integrity policy, synthetic lab exercises are clearly separated from host-blocked
            external forensic image evaluations.
          </p>
          <div style={{ display: "grid", gap: "0.85rem", marginBottom: "2.5rem" }}>
            {LAB_EXERCISES.map((lab) => (
              <div key={lab.id} className="editorial-box">
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.35rem" }}>
                  <strong>
                    {lab.id}: {lab.title}
                  </strong>
                  <span className={`badge ${lab.badgeClass}`}>{lab.status}</span>
                </div>
                <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--text-secondary)" }}>{lab.scope}</p>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
            <Link href="/case-studies" className="btn btn-primary">
              Inspect Detailed Case Studies
            </Link>
            <Link href="/docs" className="btn btn-secondary">
              Browse Full Documentation
            </Link>
            <a
              href={`${SITE.repoUrl}/blob/main/FORENSIC_METHODOLOGY.md`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              Read FORENSIC_METHODOLOGY.md ↗
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
