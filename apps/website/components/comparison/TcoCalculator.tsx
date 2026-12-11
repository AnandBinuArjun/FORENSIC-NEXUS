"use client";

import { useMemo, useState } from "react";

export function TcoCalculator() {
  const [examiners, setExaminers] = useState<number>(3);
  const [commercialSeatQuote, setCommercialSeatQuote] = useState<number>(0);
  const [annualInfraUsd, setAnnualInfraUsd] = useState<number>(4800);
  const [annualStorageTb, setAnnualStorageTb] = useState<number>(10);
  const [storageCostPerTbYear, setStorageCostPerTbYear] = useState<number>(300);
  const [annualOpsTrainingUsd, setAnnualOpsTrainingUsd] = useState<number>(3000);

  const summary = useMemo(() => {
    const storageTotal = annualStorageTb * storageCostPerTbYear;
    const fnAnnual = annualInfraUsd + storageTotal + annualOpsTrainingUsd;
    const commercialLicences = examiners * commercialSeatQuote;
    const commercialAnnual = commercialLicences + annualInfraUsd + storageTotal + annualOpsTrainingUsd;
    return {
      storageTotal,
      fnAnnual,
      fnThreeYear: fnAnnual * 3,
      commercialLicences,
      commercialAnnual,
      commercialThreeYear: commercialAnnual * 3,
    };
  }, [examiners, commercialSeatQuote, annualInfraUsd, annualStorageTb, storageCostPerTbYear, annualOpsTrainingUsd]);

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
        Interactive Self-Service Estimator (Zero Fabricated Vendor Prices)
      </p>
      <h2 style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "1.35rem", margin: "0 0 0.65rem 0" }}>
        3-Year Total Cost of Ownership (TCO) Planner
      </h2>
      <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", margin: "0 0 1.25rem 0" }}>
        Open-source software eliminates licence fees, <strong>not</strong> infrastructure, storage,
        training, or engineering operations. Enter your own vendor quote and infrastructure costs
        below to compare honestly.
      </p>

      <div className="grid-3" style={{ marginBottom: "1.5rem" }}>
        <div>
          <label htmlFor="tco-seats" className="eyebrow" style={{ display: "block", marginBottom: "0.3rem" }}>
            Examiner Seats
          </label>
          <input
            id="tco-seats"
            type="number"
            min={1}
            max={500}
            value={examiners}
            onChange={(e) => setExaminers(Math.max(1, Number(e.target.value) || 1))}
            style={inputStyle}
          />
        </div>

        <div>
          <label htmlFor="tco-quote" className="eyebrow" style={{ display: "block", marginBottom: "0.3rem" }}>
            Your Vendor Quote / Seat / Year (USD)
          </label>
          <input
            id="tco-quote"
            type="number"
            min={0}
            step={100}
            value={commercialSeatQuote}
            onChange={(e) => setCommercialSeatQuote(Math.max(0, Number(e.target.value) || 0))}
            style={inputStyle}
          />
        </div>

        <div>
          <label htmlFor="tco-infra" className="eyebrow" style={{ display: "block", marginBottom: "0.3rem" }}>
            Servers / PostgreSQL / Compute / Year (USD)
          </label>
          <input
            id="tco-infra"
            type="number"
            min={0}
            step={100}
            value={annualInfraUsd}
            onChange={(e) => setAnnualInfraUsd(Math.max(0, Number(e.target.value) || 0))}
            style={inputStyle}
          />
        </div>

        <div>
          <label htmlFor="tco-tb" className="eyebrow" style={{ display: "block", marginBottom: "0.3rem" }}>
            Evidence Vault Storage (TB)
          </label>
          <input
            id="tco-tb"
            type="number"
            min={1}
            max={10000}
            value={annualStorageTb}
            onChange={(e) => setAnnualStorageTb(Math.max(1, Number(e.target.value) || 1))}
            style={inputStyle}
          />
        </div>

        <div>
          <label htmlFor="tco-tb-cost" className="eyebrow" style={{ display: "block", marginBottom: "0.3rem" }}>
            Object Lock Storage / TB / Year (USD)
          </label>
          <input
            id="tco-tb-cost"
            type="number"
            min={0}
            step={25}
            value={storageCostPerTbYear}
            onChange={(e) => setStorageCostPerTbYear(Math.max(0, Number(e.target.value) || 0))}
            style={inputStyle}
          />
        </div>

        <div>
          <label htmlFor="tco-ops" className="eyebrow" style={{ display: "block", marginBottom: "0.3rem" }}>
            Admin, Support &amp; Training / Year (USD)
          </label>
          <input
            id="tco-ops"
            type="number"
            min={0}
            step={250}
            value={annualOpsTrainingUsd}
            onChange={(e) => setAnnualOpsTrainingUsd(Math.max(0, Number(e.target.value) || 0))}
            style={inputStyle}
          />
        </div>
      </div>

      <div className="grid-2">
        <div className="editorial-box" style={{ background: "var(--bg-sage)" }}>
          <span className="badge badge-supported" style={{ marginBottom: "0.5rem" }}>ForensicNexus (Apache-2.0)</span>
          <div className="page-title mono" style={{ fontSize: "1.85rem", marginBottom: "0.25rem" }}>
            ${summary.fnAnnual.toLocaleString()} / yr
          </div>
          <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-secondary)" }}>
            3-Year Estimated Total: <strong>${summary.fnThreeYear.toLocaleString()}</strong> · Software licence: $0 ·
            Infra + Storage (${summary.storageTotal.toLocaleString()}) + Ops/Training included.
          </p>
        </div>

        <div className="editorial-box" style={{ background: "var(--bg-canvas)" }}>
          <span className="badge badge-info" style={{ marginBottom: "0.5rem" }}>Commercial Suite (Using Your Quote)</span>
          <div className="page-title mono" style={{ fontSize: "1.85rem", marginBottom: "0.25rem" }}>
            {commercialSeatQuote > 0 ? `$${summary.commercialAnnual.toLocaleString()} / yr` : "Enter vendor quote"}
          </div>
          <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-secondary)" }}>
            {commercialSeatQuote > 0
              ? `3-Year Estimated Total: $${summary.commercialThreeYear.toLocaleString()} (Licences: $${summary.commercialLicences.toLocaleString()}/yr + Infra/Storage/Ops).`
              : "We do not fabricate commercial pricing. Enter your vendor quote above to calculate a side-by-side 3-year estimate."}
          </p>
        </div>
      </div>
    </div>
  );
}
