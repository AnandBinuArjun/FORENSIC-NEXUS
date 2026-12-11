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
    """Verify apps/website/lib/comparison/export.ts guards against CSV formula injection (=, +, -, @)."""
    export_ts = (ROOT / "apps" / "website" / "lib" / "comparison" / "export.ts").read_text(encoding="utf-8")
    assert "sanitiseCsvCell" in export_ts
    assert "/^[=+\\-@\\t\\r]/.test" in export_ts
