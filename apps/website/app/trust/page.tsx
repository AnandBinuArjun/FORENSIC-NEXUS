import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Trust & Validation Centre",
  description:
    "Transparent engineering status for ForensicNexus: verified automated tests, CI workflows, synthetic laboratory validation, and open release blockers.",
  alternates: { canonical: "/trust" },
};

const VALIDATION_ROWS = [
  {
    area: "Backend API, Auth, Custody & Release Tests",
    status: "VERIFIED (Automated)",
    badge: "badge-verified",
    evidence: "84+ local tests passing; PostgreSQL RLS & MinIO Object Lock verified in Linux CI.",
  },
  {
    area: "Desktop Security & Loopback IPC",
    status: "VERIFIED (Automated)",
    badge: "badge-verified",
    evidence: "9/9 tests in tests/desktop/test_desktop_security.py covering token, origin, and recursive SHA-256 staging.",
  },
  {
    area: "Supply-Chain Security & SAST",
    status: "VERIFIED (CI)",
    badge: "badge-verified",
    evidence: "CodeQL, Bandit, Gitleaks, pip-audit, npm audit, and Trivy container policies active in CI.",
  },
  {
    area: "Local-First Grounded AI (4-Scenario Smoke)",
    status: "VERIFIED (Lab CI)",
    badge: "badge-verified",
    evidence: "Live Ollama qwen2.5:3b smoke test passed with citation grounding & abstention guardrails; 100-scenario suite pending.",
  },
  {
    area: "Windows 11 x64 Native Installers (NSIS / MSI)",
    status: "IN PROGRESS / UNSIGNED",
    badge: "badge-alpha",
    evidence: "Windows CI staging bug fixed; clean-machine install validation & Authenticode signing pending.",
  },
  {
    area: "Volatility 3 External Reference Memory Validation",
    status: "BLOCKED / PENDING",
    badge: "badge-blocked",
    evidence: "Requires authorised NIST CFReDS / Digital Corpora reference memory images.",
  },
  {
    area: "Independent Forensic & Security Review",
    status: "PENDING HUMAN REVIEW",
    badge: "badge-blocked",
    evidence: "Required prior to any production release classification; never self-certified.",
  },
];

export default function TrustPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Trust & Validation", path: "/trust" },
        ])}
      />
      <section className="section">
        <div className="container">
          <p className="eyebrow">Evidence-Based Transparency</p>
          <h1 className="page-title">Trust &amp; Validation Centre</h1>
          <p className="lead">
            ForensicNexus never fabricates certifications, benchmarks, or legal admissibility claims.
            Below is the honest current classification of every major engineering domain.
          </p>

          <div className="table-wrap" style={{ marginBottom: "2rem" }}>
            <table className="nexus-table">
              <thead>
                <tr>
                  <th>Domain</th>
                  <th>Status</th>
                  <th>Recorded Evidence &amp; Scope</th>
                </tr>
              </thead>
              <tbody>
                {VALIDATION_ROWS.map((row) => (
                  <tr key={row.area}>
                    <td><strong>{row.area}</strong></td>
                    <td><span className={`badge ${row.badge}`}>{row.status}</span></td>
                    <td>{row.evidence}</td>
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
            <Link href="/roadmap" className="btn btn-secondary">
              View Open Blockers &amp; Roadmap
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
