# Isolated Forensic Sandbox Validation (Task 4)

**Orchestrator Bridge:** `services/worker/sandbox_runner.py` &rarr; `services/worker/sandbox_entrypoint.py`  
**Container Specification:** `services/worker/Dockerfile.forensics` + `infra/docker-compose.forensics.yml`

## Verified Isolation Controls (Live Ubuntu CI `412bd12` + `verify_production.sh`)
- `--network=none`: Outbound TCP connection to `1.1.1.1:53` raises `OSError` (verified at runtime).
- `--read-only`: Write attempt to `/etc/fn_write_test` raises `OSError` (verified at runtime).
- Non-root UID (`os.geteuid() != 0`), `--cap-drop=ALL`, `--security-opt=no-new-privileges:true`, `--pids-limit=128`, `--memory=4g`, `--cpus=2`.
- Single-file read-only mount (`:/evidence/input.bin:ro`) with zero DB credentials, zero custody signing keys, and zero cloud AI keys (`test_docker_sandbox_command_enforces_strict_isolation`).
- Pre-execution SHA-256 verification inside `sandbox_entrypoint.py` (mismatched digest exits with code `3`).
