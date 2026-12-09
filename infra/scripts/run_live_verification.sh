#!/usr/bin/env bash
# One-command live infrastructure verification for Docker-enabled lab / CI hosts.
set -euo pipefail

echo "=== 1. Starting PostgreSQL, MinIO, RabbitMQ, Keycloak ==="
docker compose -f infra/docker-compose.yml up -d postgres minio rabbitmq keycloak

echo "=== 2. Waiting for PostgreSQL health ==="
until docker compose -f infra/docker-compose.yml exec -T postgres pg_isready -U fn_admin -d forensicnexus; do
  sleep 2
done

echo "=== 3. Configuring non-owner app_runtime password & running live RLS pytest ==="
docker compose -f infra/docker-compose.yml exec -T postgres psql -U fn_admin -d forensicnexus \
  -c "ALTER ROLE app_runtime WITH PASSWORD 'fn_runtime_pw';"

POSTGRES_TEST_URL="postgresql+asyncpg://app_runtime:fn_runtime_pw@127.0.0.1:5432/forensicnexus" \
  python3 -m pytest tests -v

echo "=== 4. Building isolated no-network forensic worker image ==="
docker build -f services/worker/Dockerfile.forensics -t forensicnexus-worker-forensics:local .
docker run --rm --network=none --read-only --cap-drop=ALL --security-opt=no-new-privileges:true \
  forensicnexus-worker-forensics:local python -c "import shutil; print({t: bool(shutil.which(t)) for t in ['fls','ewfinfo','yara','vol']})"

echo "=== Live infrastructure verification complete ==="
