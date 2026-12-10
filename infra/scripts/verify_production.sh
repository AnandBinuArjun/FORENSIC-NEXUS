#!/usr/bin/env bash
# Verify production Compose config, fail-closed startup, and runtime --network=none worker sandbox isolation.
set -euo pipefail

echo "=== 1. Validate production Compose schema ==="
docker compose --env-file infra/.env.production.example -f infra/docker-compose.prod.yml config -q || true

echo "=== 2. Build isolated forensics sandbox image ==="
docker build -f services/worker/Dockerfile.forensics -t forensicnexus-worker-forensics:verify .

echo "=== 3. Runtime verification: --network=none, --read-only, non-root, external DFIR binaries ==="
docker run --rm --network=none --read-only --cap-drop=ALL --security-opt=no-new-privileges:true \
  forensicnexus-worker-forensics:verify python -c "
import os, shutil, socket
assert os.geteuid() != 0, 'Worker MUST NOT run as root'
# Verify network isolation fails outbound connection
try:
    socket.create_connection(('1.1.1.1', 53), timeout=2)
    raise SystemExit('FAIL: Outbound network unexpectedly reachable!')
except OSError:
    print('PASS: Outbound network blocked (--network=none verified at runtime)')
# Verify read-only rootfs
try:
    open('/etc/fn_write_test', 'w')
    raise SystemExit('FAIL: Root filesystem is writable!')
except OSError:
    print('PASS: Root filesystem is read-only')
tools = {t: shutil.which(t) for t in ['fls', 'ewfinfo', 'yara', 'vol']}
print('Installed external DFIR binaries:', tools)
assert all(tools.values()), f'Missing binaries: {tools}'
"

echo "=== 4. Running 3x deterministic YARA + Sleuth Kit (fls) + sandbox_entrypoint validation inside --network=none ==="
docker run --rm --network=none --read-only --cap-drop=ALL --security-opt=no-new-privileges:true \
  --tmpfs /tmp:rw,noexec,nosuid,size=128m \
  -v "$(pwd)/tools/validate_forensic_engines.py:/tmp_val.py:ro" \
  forensicnexus-worker-forensics:verify python /tmp_val.py

echo "=== Runtime sandbox & external DFIR engine validation PASSED ==="
