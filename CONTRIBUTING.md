# Contributing to ForensicNexus

Thank you for contributing to ForensicNexus. Every contribution must uphold evidence integrity, strict access control, and transparent validation.

## Core Principles
1. **Read Specifications First:** Review [AGENTS.md](AGENTS.md), [ARCHITECTURE.md](ARCHITECTURE.md), [SECURITY.md](SECURITY.md), and [FORENSIC_METHODOLOGY.md](FORENSIC_METHODOLOGY.md).
2. **Evidence & Test Integrity:** Never commit real customer/employee data, raw evidence images, secrets, or unlicensed fixtures. Never fabricate test outcomes or skip failing tests.
3. **Allowlisted Tools Only:** Never use `shell=True` or interpolate paths into shell strings.
4. **Human Review Gates:** Changes affecting custody cryptography, PostgreSQL RLS, OIDC/RBAC, evidence deletion/disposition, or external AI egress require independent maintainer review.

## Local Verification Before Opening a Pull Request
```bash
python -m pytest tests -v
python tools/verify_readiness.py
python scripts/documentation/validate_assets.py
cd apps/web && npm run typecheck && npm run build
```

## Forensic Method Contributions
New parser adapters must live under `services/worker/adapters/`, register in `adapters/registry.py`, include 3x deterministic repeatability tests and negative/malformed fixture tests, and document limitations in [docs/METHOD_REGISTER.md](docs/METHOD_REGISTER.md).
