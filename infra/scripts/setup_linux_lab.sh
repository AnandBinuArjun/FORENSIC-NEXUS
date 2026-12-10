#!/usr/bin/env bash
# Idempotent Ubuntu 24.04 LTS lab bootstrap (non-privileged Python/Node steps; prints sudo steps if Docker missing).
set -euo pipefail

echo "=== Checking base tools ==="
if ! command -v docker >/dev/null 2>&1; then
  echo "Docker Engine is not installed. Run with sudo on Ubuntu 24.04:" >&2
  echo "  sudo apt-get update && sudo apt-get install -y docker.io docker-compose-v2 postgresql-client" >&2
  exit 1
fi

python3 -m pip install --user -r services/api/requirements.txt
(cd apps/web && npm install --no-audit --no-fund)
echo "=== Lab Python and Web dependencies ready ==="
