# Ubuntu 24.04 LTS Lab Setup Guide

1. Install system prerequisites (requires `sudo` on Ubuntu 24.04 LTS):
   ```bash
   sudo apt-get update
   sudo apt-get install -y git python3 python3-pip nodejs npm docker.io docker-compose-v2 postgresql-client
   sudo usermod -aG docker "$USER"
   ```
2. Log out and back in, then run:
   ```bash
   bash infra/scripts/check_dependencies.sh
   bash infra/scripts/setup_linux_lab.sh
   cp .env.example .env
   bash infra/scripts/start_lab.sh
   ```
3. Execute full live validation (PostgreSQL 16 RLS, `--network=none` forensics sandbox, 3x YARA/Sleuth Kit, and benchmark):
   ```bash
   bash infra/scripts/run_validation.sh
   ```
