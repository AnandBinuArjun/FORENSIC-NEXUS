"use client";

import { useMemo, useState } from "react";
import { calculateTco, CURRENCY_SYMBOLS, type CurrencyCode } from "@/lib/comparison/tco";

export function TcoCalculator() {
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [years, setYears] = useState<number>(3);
  const [examiners, setExaminers] = useState<number>(3);
  const [commercialSeatQuote, setCommercialSeatQuote] = useState<number>(0);
  const [annualInfra, setAnnualInfra] = useState<number>(4800);
  const [initialStorageTb, setInitialStorageTb] = useState<number>(10);
  const [storageCostPerTbYear, setStorageCostPerTbYear] = useState<number>(300);
  const [annualBackupEgress, setAnnualBackupEgress] = useState<number>(1200);
  const [annualOpsTraining, setAnnualOpsTraining] = useState<number>(3000);
  const [annualGrowthPct, setAnnualGrowthPct] = useState<number>(15);
  const [annualEscalationPct, setAnnualEscalationPct] = useState<number>(5);

  const sym = CURRENCY_SYMBOLS[currency];

  const result = useMemo(
    () =>
      calculateTco({
        examiners,
        commercialSeatQuote,
        annualInfra,
        initialStorageTb,
        storageCostPerTbYear,
        annualBackupEgress,
        annualOpsTraining,
        annualGrowthPct,
        annualEscalationPct,
        years,
      }),
    [
      examiners,
      commercialSeatQuote,
      annualInfra,
      initialStorageTb,
      storageCostPerTbYear,
      annualBackupEgress,
      annualOpsTraining,
      annualGrowthPct,
      annualEscalationPct,
      years,
    ]
  );

  const applyPreset = (preset: "uk-lab" | "us-ent" | "eu-reg") => {
    if (preset === "uk-lab") {
      setCurrency("GBP");
      setExaminers(2);
      setAnnualInfra(2400);
      setInitialStorageTb(5);
      setStorageCostPerTbYear(240);
      setAnnualBackupEgress(600);
      setAnnualOpsTraining(2000);
      setAnnualGrowthPct(10);
      setAnnualEscalationPct(4);
    } else if (preset === "us-ent") {
      setCurrency("USD");
      setExaminers(8);
      setAnnualInfra(12000);
      setInitialStorageTb(40);
      setStorageCostPerTbYear(300);
      setAnnualBackupEgress(3600);
      setAnnualOpsTraining(8000);
      setAnnualGrowthPct(20);
      setAnnualEscalationPct(5);
    } else {
      setCurrency("EUR");
      setExaminers(5);
      setAnnualInfra(8500);
      setInitialStorageTb(25);
      setStorageCostPerTbYear(280);
      setAnnualBackupEgress(2400);
      setAnnualOpsTraining(5500);
      setAnnualGrowthPct(15);
      setAnnualEscalationPct(4);
    }
  };

  const inputStyle = {
    width: "100%",
    minHeight: "40px",
    padding: "0.45rem 0.7rem",
    borderRadius: "6px",
    border: "1px solid var(--border-strong)",
    background: "var(--bg-surface)",
    color: "var(--text-primary)",
    font: "inherit",
  };

  return (
    <div className="editorial-box">
      <p className="eyebrow" style={{ marginBottom: "0.35rem" }}>
        Interactive Self-Service Estimator (User-Entered Assumptions · Zero Fabricated Market Prices)
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: "0.75rem" }}>
        <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.35rem", margin: 0 }}>
          {years}-Year Total Cost of Ownership (TCO) Planner
        </h2>
        <div className="cta-row">
          <button type="button" className="btn btn-secondary" style={{ minHeight: "34px", padding: "0.25rem 0.7rem", fontSize: "0.8rem" }} onClick={() => applyPreset("uk-lab")}>
            UK Small Lab (GBP)
          </button>
          <button type="button" className="btn btn-secondary" style={{ minHeight: "34px", padding: "0.25rem 0.7rem", fontSize: "0.8rem" }} onClick={() => applyPreset("us-ent")}>
            US Enterprise (USD)
          </button>
          <button type="button" className="btn btn-secondary" style={{ minHeight: "34px", padding: "0.25rem 0.7rem", fontSize: "0.8rem" }} onClick={() => applyPreset("eu-reg")}>
            EU Regulated (EUR)
          </button>
        </div>
      </div>

      <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", margin: "0 0 1.25rem 0" }}>
        Open-source software eliminates software licence fees, <strong>not</strong> infrastructure,
        Object Lock storage, backups, training, or operations. Presets above are illustrative
        starting assumptions—adjust every field to match your actual quotes.
      </p>

      <div className="grid-4" style={{ marginBottom: "1.5rem" }}>
        <div>
          <label htmlFor="tco-currency" className="eyebrow" style={{ display: "block", marginBottom: "0.3rem" }}>Currency</label>
          <select id="tco-currency" value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)} style={inputStyle}>
            <option value="USD">USD ($)</option>
            <option value="GBP">GBP (£)</option>
            <option value="EUR">EUR (€)</option>
          </select>
        </div>
        <div>
          <label htmlFor="tco-years" className="eyebrow" style={{ display: "block", marginBottom: "0.3rem" }}>Horizon (Years)</label>
          <input id="tco-years" type="number" min={1} max={5} value={years} onChange={(e) => setYears(Math.min(5, Math.max(1, Number(e.target.value) || 1)))} style={inputStyle} />
        </div>
        <div>
          <label htmlFor="tco-seats" className="eyebrow" style={{ display: "block", marginBottom: "0.3rem" }}>Examiner Seats</label>
          <input id="tco-seats" type="number" min={1} max={500} value={examiners} onChange={(e) => setExaminers(Math.max(1, Number(e.target.value) || 1))} style={inputStyle} />
        </div>
        <div>
          <label htmlFor="tco-quote" className="eyebrow" style={{ display: "block", marginBottom: "0.3rem" }}>Vendor Quote / Seat / Yr ({sym})</label>
          <input id="tco-quote" type="number" min={0} step={100} value={commercialSeatQuote} onChange={(e) => setCommercialSeatQuote(Math.max(0, Number(e.target.value) || 0))} style={inputStyle} />
        </div>
        <div>
          <label htmlFor="tco-infra" className="eyebrow" style={{ display: "block", marginBottom: "0.3rem" }}>Compute &amp; DB / Yr ({sym})</label>
          <input id="tco-infra" type="number" min={0} step={100} value={annualInfra} onChange={(e) => setAnnualInfra(Math.max(0, Number(e.target.value) || 0))} style={inputStyle} />
        </div>
        <div>
          <label htmlFor="tco-tb" className="eyebrow" style={{ display: "block", marginBottom: "0.3rem" }}>Year 1 Vault Storage (TB)</label>
          <input id="tco-tb" type="number" min={1} max={10000} value={initialStorageTb} onChange={(e) => setInitialStorageTb(Math.max(1, Number(e.target.value) || 1))} style={inputStyle} />
        </div>
        <div>
          <label htmlFor="tco-tb-cost" className="eyebrow" style={{ display: "block", marginBottom: "0.3rem" }}>Object Lock / TB / Yr ({sym})</label>
          <input id="tco-tb-cost" type="number" min={0} step={25} value={storageCostPerTbYear} onChange={(e) => setStorageCostPerTbYear(Math.max(0, Number(e.target.value) || 0))} style={inputStyle} />
        </div>
        <div>
          <label htmlFor="tco-backup" className="eyebrow" style={{ display: "block", marginBottom: "0.3rem" }}>Backups &amp; Egress / Yr ({sym})</label>
          <input id="tco-backup" type="number" min={0} step={100} value={annualBackupEgress} onChange={(e) => setAnnualBackupEgress(Math.max(0, Number(e.target.value) || 0))} style={inputStyle} />
        </div>
        <div>
          <label htmlFor="tco-ops" className="eyebrow" style={{ display: "block", marginBottom: "0.3rem" }}>Ops, Support &amp; Training ({sym})</label>
          <input id="tco-ops" type="number" min={0} step={250} value={annualOpsTraining} onChange={(e) => setAnnualOpsTraining(Math.max(0, Number(e.target.value) || 0))} style={inputStyle} />
        </div>
        <div>
          <label htmlFor="tco-growth" className="eyebrow" style={{ display: "block", marginBottom: "0.3rem" }}>Annual Data Growth (%)</label>
          <input id="tco-growth" type="number" min={0} max={200} value={annualGrowthPct} onChange={(e) => setAnnualGrowthPct(Math.max(0, Number(e.target.value) || 0))} style={inputStyle} />
        </div>
        <div>
          <label htmlFor="tco-esc" className="eyebrow" style={{ display: "block", marginBottom: "0.3rem" }}>Annual Cost Escalation (%)</label>
          <input id="tco-esc" type="number" min={0} max={50} value={annualEscalationPct} onChange={(e) => setAnnualEscalationPct(Math.max(0, Number(e.target.value) || 0))} style={inputStyle} />
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: "1.5rem" }}>
        <div className="editorial-box" style={{ background: "var(--bg-sage)" }}>
          <span className="badge badge-supported" style={{ marginBottom: "0.5rem" }}>ForensicNexus (Apache-2.0)</span>
          <div className="page-title mono" style={{ fontSize: "1.85rem", marginBottom: "0.25rem" }}>
            {sym}{result.fnTotal.toLocaleString()} ({years} yr)
          </div>
          <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-secondary)" }}>
            Software licence: {sym}0 · Includes compute, compounded Object Lock storage, backups/egress, and ops/training.
          </p>
        </div>

        <div className="editorial-box" style={{ background: "var(--bg-canvas)" }}>
          <span className="badge badge-info" style={{ marginBottom: "0.5rem" }}>Commercial Suite (Using Your Quote)</span>
          <div className="page-title mono" style={{ fontSize: "1.85rem", marginBottom: "0.25rem" }}>
            {commercialSeatQuote > 0 ? `${sym}${result.commercialTotal.toLocaleString()} (${years} yr)` : "Enter vendor quote"}
          </div>
          <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-secondary)" }}>
            {commercialSeatQuote > 0
              ? `Includes ${sym}${result.licenceDeltaTotal.toLocaleString()} in escalated seat licences + identical infrastructure/storage/ops baseline.`
              : "Enter your vendor seat quote above to compute a side-by-side multi-year estimate."}
          </p>
        </div>
      </div>

      <div className="table-wrap" style={{ marginBottom: "1rem" }}>
        <table className="editorial-table">
          <thead>
            <tr>
              <th>Year</th>
              <th>Projected Storage (TB)</th>
              <th>ForensicNexus Annual ({currency})</th>
              <th>Commercial Annual ({currency})</th>
            </tr>
          </thead>
          <tbody>
            {result.breakdown.map((row) => (
              <tr key={row.year}>
                <td className="mono">Year {row.year}</td>
                <td className="mono">{row.storageTb} TB</td>
                <td className="mono">{sym}{row.fnAnnual.toLocaleString()}</td>
                <td className="mono">{commercialSeatQuote > 0 ? `${sym}${row.commercialAnnual.toLocaleString()}` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mono" style={{ fontSize: "0.76rem", color: "var(--text-muted)", margin: 0 }}>
        Formula: Annual(y) = [StorageTB × (1 + growth)^(y-1) × StorageCost + Infra + Backup + Ops + (Seats × Quote)] × (1 + escalation)^(y-1)
      </p>
    </div>
  );
}
