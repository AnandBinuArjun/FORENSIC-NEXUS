[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Contribution Guide**

# Contribution Guide

> How to contribute code, forensic adapters, tests, and documentation under Apache-2.0.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Contributors |
| **Implementation Status** | Active |
| **Validation Level** | Maintained |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `0085a49` |

---

# Contributing to ForensicNexus

Thank you for contributing to ForensicNexus. Every contribution must uphold evidence integrity, strict access control, and transparent validation.

## Core Principles
1. **Read Specifications First:** Review [AGENTS.md](Developer-Guide), [ARCHITECTURE.md](System-Architecture), [SECURITY.md](Security-Architecture), and [FORENSIC_METHODOLOGY.md](Digital-Forensics-Methodology).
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
New parser adapters must live under `services/worker/adapters/`, register in `adapters/registry.py`, include 3x deterministic repeatability tests and negative/malformed fixture tests, and document limitations in [docs/METHOD_REGISTER.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/METHOD_REGISTER.md).
