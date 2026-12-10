# Feature Gap Analysis

**Date:** 2026-12-10

| Domain | Classification | Current State | Gap to Complete |
|---|---|---|---|
| **Evidence Storage (`vault.py`)** | Partially Implemented | Local filesystem backend with `0444` permissions | Fix path containment (`is_relative_to`), symlink/race guards, implement genuine `S3ObjectLockVault` |
| **PostgreSQL 16 RLS** | Implemented (Basic CI Test) | `001`–`003` migrations apply cleanly; basic `SELECT` isolation passes in CI | Add adversarial multi-tenant, pool-reset, revocation, trigger-rejection, and privilege-escalation tests |
| **Production Docker Deployment** | Partially Implemented | Dev `infra/docker-compose.yml` & Dockerfiles exist | Add `infra/docker-compose.prod.yml`, TLS ingress, Object Lock bucket init, migration service, resource limits, network separation |
| **External Forensic Engines** | Blocked (Host Binaries) | Allowlisted subprocess wrappers + `Dockerfile.forensics` implemented | Validate against NIST CFReDS / Digital Corpora on a Docker/Linux host |
| **Windows Artefacts** | Partially Implemented | EVTX XML/JSONL parser validated (3x determinism) | Add LNK binary header, Recycle Bin `$I` binary metadata, PowerShell/RDP/Auth log normalisers |
| **Cloud, Network & Email** | Partially Implemented | AWS CloudTrail, Azure Activity, GCP Audit, libpcap, EML implemented | Add AWS VPC Flow, GuardDuty, Entra ID, M365, MBOX, SPF/DKIM/DMARC header interpretation |
| **Browser, Mobile & OT** | Partially Implemented | Mobile JSON & OT CSV implemented | Add Chromium/Firefox SQLite history/downloads/bookmarks parser + MQTT & CAN bus log importers |
| **Local AI (Ollama)** | Partially Implemented | Policy gate, case isolation, redaction, injection scan, extractive draft | Add real Ollama HTTP client with timeout & server-side citation verification |
| **Forensic Reporting** | Partially Implemented | Ed25519-signed JSON report generation implemented | Add printable HTML/PDF-ready & Markdown/JSON report export + offline report verifier (`tools/verify_report.py`) |
| **Playwright Screenshots & Case Studies** | Blocked (Host Tooling) | Capture harness & template ready | Execute on Playwright/Docker host with authorised datasets |
