import type { Metadata } from "next";
import Link from "next/link";
import { ComparisonDisclaimer } from "@/components/comparison/ComparisonDisclaimer";
import { Breadcrumbs } from "@/components/EditorialPrimitives";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Forensic Benchmark & Validation Centre",
  description:
    "Reproducible ForensicNexus internal laboratory measurements (1 GiB streaming SHA-256 Python heap & throughput) and transparent status of pending external NIST CFReDS & AI benchmarks.",
  alternates: { canonical: "/compare/benchmarks" },
};

const BENCHMARKS = [
  {
    metric: "1 GiB Streaming SHA-256 Ingestion (Python Heap)",
    measured: "1.01 MiB peak heap · 318.03 MiB/s",
    status: "MEASURED (Synthetic Lab)",
    badge: "badge-supported",
    notes: "Python heap measured via tracemalloc (distinct from total OS process RSS); O(1) flat memory across 10x file-size scaling.",
  },
  {
    metric: "Synthetic Laboratory Cases (01, 02, 04, 05)",
    measured: "4 / 5 Executed & Verified",
    status: "LAB VALIDATED",
    badge: "badge-supported",
    notes: "Windows endpoint, disk/Sleuth Kit, network/email, and AWS CloudTrail synthetic fixtures with 5 signed report formats.",
  },
  {
    metric: "Local-First AI Grounding & Abstention (qwen2.5:3b)",
    measured: "4 / 4 Smoke Scenarios Passed (CI)",
    status: "PARTIAL (Smoke Only)",
    badge: "badge-experimental",
    notes: "100-scenario held-out evaluation dataset (60 dev / 40 held-out) prepared; full live run pending dedicated GPU/CPU runner.",
  },
  {
    metric: "External Known-Answer Datasets (NIST CFReDS / Digital Corpora)",
    measured: "Not Yet Executed",
    status: "PENDING DATASET",
    badge: "badge-blocked",
    notes: "Case 03 Volatility 3 memory forensics and external cross-tool accuracy benchmarks await authorised reference images.",
  },
  {
    metric: "Head-to-Head Competitor Speed Benchmarks",
    measured: "Not Published",
    status: "NOT EXECUTED",
    badge: "badge",
    notes: "ForensicNexus never publishes fabricated or unverified competitor speed comparisons.",
  },
];

export default function CompareBenchmarksPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Compare", path: "/compare" },
          { name: "Benchmark Centre", path: "/compare/benchmarks" },
        ])}
      />
      <section className="section">
        <div className="container">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Compare", href: "/compare" },
              { label: "Benchmark Centre" },
            ]}
          />
          <p className="eyebrow">INTERNAL LAB MEASUREMENTS &amp; PENDING EXTERNAL VALIDATION</p>
          <h1 className="page-title">Forensic Benchmark &amp; Validation Centre</h1>
          <p className="lead">
            Only actual measured repository results are published here—explicitly distinguishing
            internal synthetic lab runs from pending external known-answer datasets and independent
            third-party audits. Python heap measurements are never compared directly against another
            product&apos;s total OS process RAM.
          </p>

          <div className="table-wrap" style={{ marginBottom: "2rem" }}>
            <table className="editorial-table">
              <thead>
                <tr>
                  <th>Benchmark</th>
                  <th>Recorded Result</th>
                  <th>Status</th>
                  <th>Methodology &amp; Scope Notes</th>
                </tr>
              </thead>
              <tbody>
                {BENCHMARKS.map((b) => (
                  <tr key={b.metric}>
                    <td><strong>{b.metric}</strong></td>
                    <td className="mono" style={{ fontSize: "0.84rem" }}>{b.measured}</td>
                    <td><span className={`badge ${b.badge}`}>{b.status}</span></td>
                    <td>{b.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="cta-row" style={{ marginBottom: "2rem" }}>
            <Link href="/trust" className="btn btn-primary">Inspect Trust Centre →</Link>
            <Link href="/compare/matrix" className="btn btn-secondary">Interactive Comparison Matrix</Link>
          </div>
          <ComparisonDisclaimer />
        </div>
      </section>
    </>
  );
}
