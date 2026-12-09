# services/worker — Isolated Forensic Worker & Allowlisted Adapters

Consumes transactional `outbox` jobs (`custody.checkpoint`, `analysis.run`), reconciles stale uploads, re-verifies vault SHA-256 prior to reading original evidence read-only, and runs allowlisted versioned adapters (`adapters/registry.py`).

Container images: `Dockerfile` (pure-Python core) and `Dockerfile.forensics` (adds `sleuthkit`, `ewf-tools`, `yara`, `volatility3`, `python-evtx` for `--network=none` isolated execution).
