#!/usr/bin/env python3
"""
ForensicNexus Competitor Comparison Data Validator.

Enforces strict data integrity across `apps/website/content/comparisons/`:
- Valid JSON schemas and unique IDs/slugs across products, capabilities, sources, assessments
- Zero orphaned product_id, capability_id, or source_id references
- Strictly valid 9-value CapabilityStatus and 6-value ValidationStatus enums
- HTTPS official URLs on all source records
- Version, edition, and verified_at present on every product
- Blocks unsupported superiority marketing phrases ("best in the world", "100% bug-free", "beats every competitor")
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DIR = REPO_ROOT / "apps" / "website" / "content" / "comparisons"

VALID_CAPABILITY_STATUSES = frozenset(
    {
        "NATIVE_SUPPORTED",
        "EXTERNAL_INTEGRATION",
        "PARTIALLY_SUPPORTED",
        "EXPERIMENTAL",
        "IMPLEMENTED_UNVALIDATED",
        "PLANNED",
        "NOT_SUPPORTED",
        "UNKNOWN",
        "NOT_APPLICABLE",
    }
)
VALID_VALIDATION_STATUSES = frozenset(
    {
        "OFFICIAL_DOCUMENTATION",
        "SOURCE_CODE_INSPECTED",
        "CI_VALIDATED",
        "LAB_VALIDATED",
        "INDEPENDENTLY_VALIDATED",
        "NOT_VERIFIED",
    }
)
VALID_EDITORIAL_STATUSES = frozenset(
    {
        "DRAFT",
        "RESEARCHED",
        "SOURCE_CHECKED",
        "TECHNICALLY_REVIEWED",
        "APPROVED_FOR_PUBLICATION",
        "STALE",
        "RETRACTED",
    }
)
FORBIDDEN_MARKETING_PHRASES = (
    "best in the world",
    "100% bug-free",
    "beats every competitor",
    "guaranteed courtroom",
    "gold standard",
    "gold-standard",
    "industry-leading",
    "best-in-class",
    "unmatched",
    "strictly superior",
    "courtroom",
)


def validate_comparison_dataset(data_dir: Path = DEFAULT_DIR) -> dict[str, Any]:
    errors: list[str] = []
    required_files = ["sources.json", "products.json", "capabilities.json", "assessments.json"]
    for fname in required_files:
        if not (data_dir / fname).is_file():
            return {"verified": False, "errors": [f"Missing required comparison data file: {data_dir / fname}"]}

    sources = json.loads((data_dir / "sources.json").read_text(encoding="utf-8"))
    products = json.loads((data_dir / "products.json").read_text(encoding="utf-8"))
    capabilities = json.loads((data_dir / "capabilities.json").read_text(encoding="utf-8"))
    assessments = json.loads((data_dir / "assessments.json").read_text(encoding="utf-8"))

    source_ids: set[str] = set()
    for src in sources:
        sid = str(src.get("id", ""))
        if not sid or sid in source_ids:
            errors.append(f"Invalid or duplicate source id: {sid!r}")
        source_ids.add(sid)
        parsed = urlparse(str(src.get("url", "")))
        if parsed.scheme != "https" or not parsed.netloc:
            errors.append(f"Source {sid!r} has non-HTTPS or invalid URL: {src.get('url')!r}")

    product_ids: set[str] = set()
    compare_slugs: set[str] = set()
    for prod in products:
        pid = str(prod.get("id", ""))
        if not pid or pid in product_ids:
            errors.append(f"Invalid or duplicate product id: {pid!r}")
        product_ids.add(pid)
        for req_field in ("name", "vendor", "version", "edition", "verified_at", "licence"):
            if not str(prod.get(req_field, "")).strip():
                errors.append(f"Product {pid!r} missing required field {req_field!r}")
        cslug = prod.get("compare_slug")
        if cslug:
            if cslug in compare_slugs:
                errors.append(f"Duplicate compare_slug: {cslug!r}")
            compare_slugs.add(cslug)
        for sid in prod.get("source_ids") or []:
            if sid not in source_ids:
                errors.append(f"Product {pid!r} references unknown source_id: {sid!r}")
        prod_text = " ".join(
            [str(prod.get("primary_use_case", ""))]
            + [str(x) for x in (prod.get("strengths") or [])]
            + [str(x) for x in (prod.get("limitations") or [])]
        ).lower()
        for phrase in FORBIDDEN_MARKETING_PHRASES:
            if phrase in prod_text:
                errors.append(f"Unsupported absolute/marketing phrase {phrase!r} in product {pid!r}")

    capability_ids: set[str] = set()
    for cap in capabilities:
        cid = str(cap.get("id", ""))
        if not cid or cid in capability_ids:
            errors.append(f"Invalid or duplicate capability id: {cid!r}")
        capability_ids.add(cid)

    seen_pairs: set[tuple[str, str]] = set()
    for rec in assessments:
        pid = str(rec.get("product_id", ""))
        cid = str(rec.get("capability_id", ""))
        if pid not in product_ids:
            errors.append(f"Assessment references unknown product_id: {pid!r}")
        if cid not in capability_ids:
            errors.append(f"Assessment references unknown capability_id: {cid!r}")
        pair = (pid, cid)
        if pair in seen_pairs:
            errors.append(f"Duplicate assessment for {pair}")
        seen_pairs.add(pair)
        st = str(rec.get("status", ""))
        val = str(rec.get("validation", ""))
        ed_st = str(rec.get("editorial_status", ""))
        if st not in VALID_CAPABILITY_STATUSES:
            errors.append(f"Assessment {pair} has invalid status: {st!r}")
        if val not in VALID_VALIDATION_STATUSES:
            errors.append(f"Assessment {pair} has invalid validation status: {val!r}")
        if ed_st not in VALID_EDITORIAL_STATUSES:
            errors.append(f"Assessment {pair} has invalid editorial_status: {ed_st!r}")
        elif ed_st != "APPROVED_FOR_PUBLICATION":
            errors.append(f"Assessment {pair} is not approved for publication (editorial_status={ed_st!r})")
        for req_meta in ("product_edition", "source_version", "confidence_level", "next_review_due"):
            if not str(rec.get(req_meta, "")).strip():
                errors.append(f"Assessment {pair} missing provenance field {req_meta!r}")
        if not rec.get("source_ids"):
            errors.append(f"Assessment {pair} has zero source_ids")
        for sid in rec.get("source_ids") or []:
            if sid not in source_ids:
                errors.append(f"Assessment {pair} references unknown source_id: {sid!r}")
        exp_lower = str(rec.get("explanation", "")).lower()
        for phrase in FORBIDDEN_MARKETING_PHRASES:
            if phrase in exp_lower:
                errors.append(f"Unsupported marketing phrase {phrase!r} in {pair}")

    return {
        "verified": not errors,
        "errors": errors,
        "products_count": len(products),
        "compared_slugs_count": len(compare_slugs),
        "capabilities_count": len(capabilities),
        "sources_count": len(sources),
        "assessments_count": len(assessments),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate ForensicNexus competitor comparison dataset")
    parser.add_argument("--dir", type=Path, default=DEFAULT_DIR)
    args = parser.parse_args()

    res = validate_comparison_dataset(args.dir)
    print(json.dumps(res, indent=2))
    return 0 if res["verified"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
