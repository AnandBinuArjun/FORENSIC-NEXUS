[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Contribution Guide**

# Contribution Guide

> How to contribute code, forensic adapters, tests, and documentation under Apache-2.0.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Contributors |
| **Implementation Status** | Active |
| **Validation Level** | Maintained |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `05b21ac` |

---

# Contributing to ForensicNexus

Thank you for contributing to **ForensicNexus — NEXUS Evidence Intelligence Studio**. Every contribution must uphold evidence integrity, strict access control, reproducibility, and transparent validation.

## 1. Code of Conduct & Governance
- All contributors must adhere to [CODE_OF_CONDUCT.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/CODE_OF_CONDUCT.md).
- Maintainer authority and escalation paths are documented in [MAINTAINERS.md](Developer-and-Maintainer).
- Before modifying code or schemas, review [AGENTS.md](Developer-Guide), [ARCHITECTURE.md](System-Architecture), [SECURITY.md](Security-Architecture), and [FORENSIC_METHODOLOGY.md](Digital-Forensics-Methodology).

## 2. Local Development Setup
```bash
git clone https://github.com/AnandBinuArjun/FORENSIC-NEXUS.git
cd FORENSIC-NEXUS

# Backend Python 3.12 environment
pip install -r services/api/requirements.txt

# Frontend Next.js environment
cd apps/web && npm ci && cd ..
```

## 3. Branch & Pull Request Workflow
1. Fork the repository or create a descriptive branch from `main` (e.g., `fix/custody-hash-check` or `docs/update-runbook`).
2. Keep pull requests focused on a single verified vertical slice.
3. Run the required local verification checks before opening a pull request:
   ```bash
   python -m pytest -q
   python tools/verify_readiness.py
   python scripts/documentation/validate_assets.py
   python scripts/repository/validate_repo_health.py
   cd apps/web && npm run typecheck && npm run build
   ```
4. Complete every section of [.github/PULL_REQUEST_TEMPLATE.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/.github/PULL_REQUEST_TEMPLATE.md) with **actual executed test commands and results** (never mark skipped or unexecuted tests as passed).

## 4. Security & Evidence Integrity Rules
- **No Shell Interpolation:** Never use `shell=True` or interpolate evidence paths into shell strings.
- **No Untrusted HTML Injection:** Never introduce `dangerouslySetInnerHTML`.
- **No Secrets or Real Evidence:** Never commit `.env` files, private keys, tokens, customer/employee data, or unauthorised forensic images.
- **Honest Maturity Labels:** Never claim production readiness, compliance certifications, or external validation without reproducible evidence.

## 5. Security-Sensitive Review Gate
Ordinary documentation, UI polish, and unit-test PRs follow standard maintainer review. Changes affecting any of the following **require explicit security-sensitive review**:
- Authentication / OIDC (`services/api/app/auth.py`, `services/api/app/config.py`)
- Custody cryptography & signing (`services/api/app/crypto.py`, `services/api/app/custody.py`)
- PostgreSQL `FORCE ROW LEVEL SECURITY` (`database/migrations/`)
- Evidence vault & retention/legal holds (`services/api/app/vault.py`, `services/api/app/routes/evidence.py`)
- Isolated forensic worker & sandbox (`services/worker/`, `infra/`)
- AI governance & egress controls (`services/api/app/routes/ai.py`)
- CI/CD & release workflows (`.github/workflows/`)

## 6. Forensic Adapter Contributions
New parser adapters must live under `services/worker/adapters/`, register in `services/worker/adapters/registry.py`, include `3×` deterministic repeatability tests and malformed-input negative tests, and document known limitations in [docs/METHOD_REGISTER.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/METHOD_REGISTER.md) and [docs/PRODUCTION_SUPPORT_MATRIX.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/PRODUCTION_SUPPORT_MATRIX.md). Unvalidated adapters remain disabled by default in production (`403`) until validated.
