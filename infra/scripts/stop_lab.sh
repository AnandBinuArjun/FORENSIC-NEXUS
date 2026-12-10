#!/usr/bin/env bash
# Stop ForensicNexus development lab stack safely (preserves volumes unless --purge is passed).
set -euo pipefail

if [ "${1:-}" = "--purge" ]; then
  docker compose -f infra/docker-compose.dev.yml down -v
else
  docker compose -f infra/docker-compose.dev.yml down
fi
