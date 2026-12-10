#!/usr/bin/env bash
# Fail-closed dependency check for ForensicNexus Linux / WSL2 lab hosts.
set -euo pipefail

MISSING=0
for bin in git python3 node npm docker; do
  if command -v "$bin" >/dev/null 2>&1; then
    echo "[OK] $bin: $(command -v "$bin")"
  else
    echo "[MISSING] $bin" >&2
    MISSING=1
  fi
done

if docker compose version >/dev/null 2>&1; then
  echo "[OK] docker compose: $(docker compose version)"
else
  echo "[MISSING] docker compose v2 plugin" >&2
  MISSING=1
fi

exit "$MISSING"
