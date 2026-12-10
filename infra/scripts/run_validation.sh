#!/usr/bin/env bash
# Run full local + live Docker/PostgreSQL/S3 Object Lock/sandbox validation on an Ubuntu/WSL2 lab host.
set -euo pipefail

bash infra/scripts/check_dependencies.sh
python3 tools/verify_readiness.py
python3 scripts/documentation/validate_assets.py
bash infra/scripts/verify_production.sh
bash infra/scripts/run_live_verification.sh
python3 tools/benchmark_ingest.py --size-mb 100
echo "=== Full ForensicNexus lab validation PASSED ==="
