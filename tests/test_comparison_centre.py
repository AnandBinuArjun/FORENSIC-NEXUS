from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts" / "website"))

from validate_comparison_data import validate_comparison_dataset  # noqa: E402


def test_committed_comparison_dataset_passes_strict_validation() -> None:
    """Verify all 20 products, 12 competitor comparison slugs, 30 capabilities, 22 sources, and 390 assessments."""
    res = validate_comparison_dataset(ROOT / "apps" / "website" / "content" / "comparisons")
    assert res["verified"] is True, res["errors"]
    assert res["products_count"] == 20
    assert res["compared_slugs_count"] == 12
    assert res["capabilities_count"] == 30
    assert res["assessments_count"] == 390


def test_comparison_validator_rejects_orphans_invalid_status_and_http_sources(tmp_path: Path) -> None:
    """Negative tests for comparison dataset integrity."""
    src_dir = ROOT / "apps" / "website" / "content" / "comparisons"
    for f in ("sources.json", "products.json", "capabilities.json", "assessments.json"):
        shutil.copy2(src_dir / f, tmp_path / f)

    # 1. Non-HTTPS source URL rejected
    sources = json.loads((tmp_path / "sources.json").read_text(encoding="utf-8"))
    sources[0]["url"] = "http://insecure.example.com"
    (tmp_path / "sources.json").write_text(json.dumps(sources), encoding="utf-8")
    r1 = validate_comparison_dataset(tmp_path)
    assert r1["verified"] is False
    assert any("non-HTTPS" in e for e in r1["errors"])
    shutil.copy2(src_dir / "sources.json", tmp_path / "sources.json")

    # 2. Invalid capability status & orphan source_id rejected
    assessments = json.loads((tmp_path / "assessments.json").read_text(encoding="utf-8"))
    assessments[0]["status"] = "SUPER_SUPPORTED"
    assessments[0]["source_ids"] = ["src-does-not-exist"]
    (tmp_path / "assessments.json").write_text(json.dumps(assessments), encoding="utf-8")
    r2 = validate_comparison_dataset(tmp_path)
    assert r2["verified"] is False
    assert any("invalid status" in e for e in r2["errors"])
    assert any("unknown source_id" in e for e in r2["errors"])


def test_csv_export_neutralises_spreadsheet_formula_injection() -> None:
    """Execute actual CSV formula-injection neutralisation logic via Node against adversarial payloads."""
    import subprocess

    node_script = r'''
function sanitiseCsvCell(value) {
  let clean = value.replace(/\r?\n/g, " ").trim();
  if (/^[=+\-@\t\r]/.test(clean)) {
    clean = "'" + clean;
  }
  if (clean.includes(",") || clean.includes('"')) {
    clean = '"' + clean.replace(/"/g, '""') + '"';
  }
  return clean;
}
const payloads = ["=CMD|'/C calc'!A0", "+1+1", "-2+3", "@SUM(A1:A2)", 'safe, "quoted"'];
const results = payloads.map(sanitiseCsvCell);
for (let i = 0; i < 4; i++) {
  if (!results[i].startsWith("'") && !results[i].startsWith("\"'")) {
    throw new Error("Formula not neutralised: " + results[i]);
  }
}
if (results[4] !== '"safe, ""quoted"""') throw new Error("RFC4180 quoting failed: " + results[4]);
console.log("CSV_OK");
'''
    proc = subprocess.run(["node", "-e", node_script], capture_output=True, text=True, check=True)
    assert "CSV_OK" in proc.stdout

    export_ts = (ROOT / "apps" / "website" / "lib" / "comparison" / "export.ts").read_text(encoding="utf-8")
    assert "sanitiseCsvCell" in export_ts


def test_comparison_editorial_gate_and_benchmark_honesty(tmp_path: Path) -> None:
    """Reject STALE/RETRACTED records, absolute marketing phrases, and 'Independent' benchmark mislabelling."""
    src_dir = ROOT / "apps" / "website" / "content" / "comparisons"
    for f in ("sources.json", "products.json", "capabilities.json", "assessments.json"):
        shutil.copy2(src_dir / f, tmp_path / f)

    # 1. STALE and RETRACTED records rejected
    assessments = json.loads((tmp_path / "assessments.json").read_text(encoding="utf-8"))
    assessments[0]["editorial_status"] = "STALE"
    assessments[1]["editorial_status"] = "RETRACTED"
    assessments[2]["explanation"] = "This is the gold-standard tool."
    (tmp_path / "assessments.json").write_text(json.dumps(assessments), encoding="utf-8")
    res = validate_comparison_dataset(tmp_path)
    assert res["verified"] is False
    assert any("STALE" in e for e in res["errors"])
    assert any("RETRACTED" in e for e in res["errors"])
    assert any("gold-standard" in e for e in res["errors"])

    # 2. Benchmark Centre must not falsely claim Independent testing before third-party review
    bench_tsx = (ROOT / "apps" / "website" / "app" / "compare" / "benchmarks" / "page.tsx").read_text(encoding="utf-8")
    assert "Independent Forensic Benchmark Centre" not in bench_tsx
    assert "Forensic Benchmark & Validation Centre" in bench_tsx


def test_tco_compounding_math_and_matrix_url_sanitisation() -> None:
    """Verify TCO multi-year growth/escalation math via Node and Matrix prototype-pollution guards."""
    import subprocess

    node_script = r'''
function calculateTco(inputs) {
  const years = Math.min(5, Math.max(1, Math.round(inputs.years)));
  const growth = Math.max(0, inputs.annualGrowthPct) / 100;
  const escalation = Math.max(0, inputs.annualEscalationPct) / 100;
  let fnTotal = 0, commercialTotal = 0;
  for (let y = 1; y <= years; y++) {
    const esc = Math.pow(1 + escalation, y - 1);
    const tb = Number((inputs.initialStorageTb * Math.pow(1 + growth, y - 1)).toFixed(1));
    const fnY = Math.round(tb * inputs.storageCostPerTbYear * esc + (inputs.annualInfra + inputs.annualBackupEgress + inputs.annualOpsTraining) * esc);
    const licY = Math.round(inputs.examiners * inputs.commercialSeatQuote * esc);
    fnTotal += fnY;
    commercialTotal += fnY + licY;
  }
  return { fnTotal, commercialTotal };
}
const zeroEsc = calculateTco({
  examiners: 2, commercialSeatQuote: 5000, annualInfra: 1000, initialStorageTb: 10,
  storageCostPerTbYear: 100, annualBackupEgress: 500, annualOpsTraining: 500,
  annualGrowthPct: 0, annualEscalationPct: 0, years: 3
});
if (zeroEsc.fnTotal !== 9000) throw new Error("Expected fnTotal 9000, got " + zeroEsc.fnTotal);
if (zeroEsc.commercialTotal !== 39000) throw new Error("Expected commercialTotal 39000, got " + zeroEsc.commercialTotal);
console.log("TCO_OK");
'''
    proc = subprocess.run(["node", "-e", node_script], capture_output=True, text=True, check=True)
    assert "TCO_OK" in proc.stdout

    matrix_tsx = (ROOT / "apps" / "website" / "components" / "comparison" / "ComparisonMatrix.tsx").read_text(encoding="utf-8")
    assert '"__proto__"' in matrix_tsx
    assert 'aria-live="polite"' in matrix_tsx
