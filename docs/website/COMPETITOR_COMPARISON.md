# ForensicNexus Competitor Comparison & Market Intelligence Centre

- **Routes:** `/compare`, `/compare/matrix`, `/compare/methodology`, `/compare/sources`, `/compare/open-source`, `/compare/commercial`, and 12 statically generated `/compare/forensicnexus-vs-*` pages.
- **Data Directory:** `apps/website/content/comparisons/` (`sources.json`, `products.json`, `capabilities.json`, `assessments.json`).
- **Validator:** `scripts/website/validate_comparison_data.py` (enforced in `.github/workflows/website-ci.yml`).

## 1. Architecture & Data Schema
- **20 Researched Tools:** ForensicNexus (`v0.1.0-alpha`), 12 compared platforms (Autopsy, Magnet AXIOM, Exterro FTK, EnCase Forensic, X-Ways Forensics, Velociraptor, Volatility 3, Timesketch, GRR Rapid Response, Cellebrite Inseyets, Belkasoft X, Oxygen Forensic Detective), and 7 complementary/external engines (The Sleuth Kit, Plaso, Wireshark, Zeek, YARA, KAPE, Dissect).
- **30 Capabilities across 12 Categories (A–L)** generating **390 source-referenced assessment records**.
- **9-Value Capability Status Model:** `NATIVE_SUPPORTED`, `EXTERNAL_INTEGRATION`, `PARTIALLY_SUPPORTED`, `EXPERIMENTAL`, `IMPLEMENTED_UNVALIDATED`, `PLANNED`, `NOT_SUPPORTED`, `UNKNOWN`, `NOT_APPLICABLE`.
- **6-Value Validation Status Model:** `OFFICIAL_DOCUMENTATION`, `SOURCE_CODE_INSPECTED`, `CI_VALIDATED`, `LAB_VALIDATED`, `INDEPENDENTLY_VALIDATED`, `NOT_VERIFIED`.

## 2. Interactive Features & Security
- **Interactive Matrix (`ComparisonMatrix.tsx`):** 2–5 platform selector, category filter, feature search, `Differences only`, `Verified only`, `Limitations only`, source inspector, shareable URL (`?products=...`), print support, and RFC 4180 CSV export with formula-injection neutralisation (`sanitiseCsvCell`).
- **Rule-Based Recommender (`UseCaseRecommender.tsx`):** Transparent rule-based guidance with zero arbitrary numerical superiority scores; explicitly states when ForensicNexus is *not* the right choice (e.g., physical mobile extraction or immediate courtroom production SLA).

## 3. Maintenance & Editorial Rules
- Never convert `UNKNOWN` into `NOT_SUPPORTED` when vendor documentation does not disclose internal architecture.
- Never fabricate pricing, benchmarks, or certifications.
- Run `python scripts/website/validate_comparison_data.py` and `pytest tests/test_comparison_centre.py` before any update.
