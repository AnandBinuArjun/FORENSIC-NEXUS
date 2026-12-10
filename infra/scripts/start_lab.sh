#!/usr/bin/env bash
# Start isolated ForensicNexus development lab stack (fail-closed if .env absent).
set -euo pipefail

if [ ! -f ".env" ]; then
  echo "ERROR: .env not found. Copy .env.example to .env and set local lab credentials first." >&2
  exit 1
fi

docker compose -f infra/docker-compose.dev.yml up -d --build
echo "ForensicNexus lab started. API: http://127.0.0.1:8000/healthz | UI: http://127.0.0.1:3000"
