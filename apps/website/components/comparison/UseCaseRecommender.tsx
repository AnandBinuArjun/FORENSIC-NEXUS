"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type FocusArea = "custody_ir" | "disk_carving" | "mobile" | "memory" | "fleet_hunting" | "timeline";
type BudgetMode = "open_source" | "commercial_ok";
type ValidationNeed = "alpha_lab_ok" | "production_courtroom";

interface Recommendation {
  product: string;
  href: string;
  reason: string;
  caveat: string;
}

export function UseCaseRecommender() {
  const [focus, setFocus] = useState<FocusArea>("custody_ir");
  const [budget, setBudget] = useState<BudgetMode>("open_source");
  const [validationNeed, setValidationNeed] = useState<ValidationNeed>("alpha_lab_ok");

  const recommendations = useMemo<Recommendation[]>(() => {
    const out: Recommendation[] = [];

    if (focus === "mobile") {
      out.push({
        product: "Cellebrite Inseyets / Oxygen Forensic Detective / Magnet AXIOM",
        href: "/compare/forensicnexus-vs-cellebrite",
        reason: "Industry-standard physical and full-file-system iOS/Android mobile extraction and app decoding.",
        caveat: "ForensicNexus does NOT perform physical mobile device extraction and is not suitable as a mobile extractor.",
      });
      return out;
    }

    if (focus === "memory") {
      out.push({
        product: "Volatility 3",
        href: "/compare/forensicnexus-vs-volatility",
        reason: "Open-source gold standard for Windows, Linux, and macOS volatile RAM analysis.",
        caveat: "ForensicNexus's Volatility 3 Case 03 integration remains validation-pending (blocked on reference RAM dump).",
      });
      return out;
    }

    if (focus === "fleet_hunting") {
      out.push({
        product: "Velociraptor (or GRR Rapid Response)",
        href: "/compare/forensicnexus-vs-velociraptor",
        reason: "Purpose-built agent architecture for fleet-wide live endpoint hunting and rapid remote triage.",
        caveat: "Pair Velociraptor collections with ForensicNexus if you also want Ed25519 custody ledgers and signed reports.",
      });
      return out;
    }

    if (focus === "disk_carving") {
      out.push({
        product: budget === "open_source" ? "Autopsy (+ The Sleuth Kit)" : "X-Ways Forensics / Exterro FTK",
        href: budget === "open_source" ? "/compare/forensicnexus-vs-autopsy" : "/compare/forensicnexus-vs-xways",
        reason: "Mature multi-file-system parsing, unallocated file carving, and independent forensic validation history.",
        caveat: "ForensicNexus relies on external Sleuth Kit workers for disk parsing rather than native carving.",
      });
      return out;
    }

    if (focus === "timeline") {
      out.push({
        product: "Timesketch (+ Plaso)",
        href: "/compare/forensicnexus-vs-timesketch",
        reason: "Mature OpenSearch-backed collaborative super-timeline exploration at multi-million-event scale.",
        caveat: "Use ForensicNexus alongside Timesketch when you also require PostgreSQL RLS multi-tenancy and signed reports.",
      });
    }

    if (validationNeed === "production_courtroom") {
      out.push({
        product: budget === "open_source" ? "Autopsy + Volatility 3 + Timesketch" : "Magnet AXIOM / Exterro FTK / EnCase",
        href: budget === "open_source" ? "/compare/open-source" : "/compare/commercial",
        reason: "Mature, independently validated platforms appropriate for immediate production or courtroom workflows.",
        caveat: "ForensicNexus is currently v0.1.0-alpha (Not Production-Ready) and should NOT be used as the sole tool in production legal proceedings.",
      });
    } else {
      out.push({
        product: "ForensicNexus (v0.1.0-alpha)",
        href: "/download",
        reason: "Strong fit for laboratory evaluation of PostgreSQL FORCE RLS multi-tenancy, Ed25519 custody ledgers, 5 signed report formats, and local-first AI (CLOUD_AI_ENABLED=false).",
        caveat: "Pre-release alpha — independent human review and clean-machine Windows UAT remain pending.",
      });
    }

    return out;
  }, [focus, budget, validationNeed]);

  return (
    <div className="editorial-box">
      <p className="eyebrow" style={{ marginBottom: "0.35rem" }}>
        Transparent Rule-Based Discovery (Zero Arbitrary Scores)
      </p>
      <h3 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.3rem", margin: "0 0 1rem 0" }}>
        Which forensic tool fits your investigation?
      </h3>

      <div className="grid-3" style={{ marginBottom: "1.5rem" }}>
        <div>
          <label htmlFor="rec-focus" className="eyebrow" style={{ display: "block", marginBottom: "0.35rem" }}>
            Primary Investigation Need
          </label>
          <select
            id="rec-focus"
            value={focus}
            onChange={(e) => setFocus(e.target.value as FocusArea)}
            style={{ width: "100%", minHeight: "42px", padding: "0.45rem", borderRadius: "6px", border: "1px solid var(--border-strong)" }}
          >
            <option value="custody_ir">Evidence Custody, RLS &amp; Signed Reporting</option>
            <option value="disk_carving">Disk Imaging &amp; Deleted-File Carving</option>
            <option value="memory">Volatile Memory (RAM) Forensics</option>
            <option value="fleet_hunting">Live Fleet Endpoint Hunting</option>
            <option value="timeline">Massive Collaborative Super-Timelines</option>
            <option value="mobile">iOS / Android Mobile Device Extraction</option>
          </select>
        </div>

        <div>
          <label htmlFor="rec-budget" className="eyebrow" style={{ display: "block", marginBottom: "0.35rem" }}>
            Licensing Preference
          </label>
          <select
            id="rec-budget"
            value={budget}
            onChange={(e) => setBudget(e.target.value as BudgetMode)}
            style={{ width: "100%", minHeight: "42px", padding: "0.45rem", borderRadius: "6px", border: "1px solid var(--border-strong)" }}
          >
            <option value="open_source">Open-Source Only (Self-Funded Infra)</option>
            <option value="commercial_ok">Commercial Licences &amp; Vendor SLAs Available</option>
          </select>
        </div>

        <div>
          <label htmlFor="rec-val" className="eyebrow" style={{ display: "block", marginBottom: "0.35rem" }}>
            Maturity Requirement
          </label>
          <select
            id="rec-val"
            value={validationNeed}
            onChange={(e) => setValidationNeed(e.target.value as ValidationNeed)}
            style={{ width: "100%", minHeight: "42px", padding: "0.45rem", borderRadius: "6px", border: "1px solid var(--border-strong)" }}
          >
            <option value="alpha_lab_ok">Lab Evaluation / Research / Alpha Testing</option>
            <option value="production_courtroom">Immediate Production / Courtroom Validation</option>
          </select>
        </div>
      </div>

      <div style={{ display: "grid", gap: "0.85rem" }}>
        {recommendations.map((rec) => (
          <div key={rec.product} className="editorial-box" style={{ background: "var(--bg-canvas)" }}>
            <h4 style={{ margin: "0 0 0.35rem 0", fontFamily: "var(--font-manrope), sans-serif" }}>
              Recommended: {rec.product}
            </h4>
            <p style={{ margin: "0 0 0.45rem 0", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
              <strong>Why:</strong> {rec.reason}
            </p>
            <p style={{ margin: "0 0 0.75rem 0", color: "var(--status-warning-text)", fontSize: "0.88rem" }}>
              <strong>Honest Caveat:</strong> {rec.caveat}
            </p>
            <Link href={rec.href} style={{ fontWeight: 600 }}>
              Inspect Comparison Details →
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
