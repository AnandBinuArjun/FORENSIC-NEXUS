#!/usr/bin/env python3
"""
Deterministic GitHub Wiki Generator for ForensicNexus — NEXUS Evidence Intelligence Studio.
Reads canonical repository documentation, docs/validation/validation-register.json,
docs/assets/screenshots/manifest.json, and contracts/openapi.json to produce a complete,
interconnected, publication-ready GitHub Wiki under docs/wiki/generated/.
"""

from __future__ import annotations

import hashlib
import json
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "docs" / "wiki" / "generated"
MANIFEST_OUT = ROOT / "docs" / "wiki" / "wiki-manifest.json"
RAW_BASE = "https://raw.githubusercontent.com/AnandBinuArjun/FORENSIC-NEXUS/main"
REPO_URL = "https://github.com/AnandBinuArjun/FORENSIC-NEXUS"


def _git_short_sha() -> str:
    res = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=str(ROOT), capture_output=True, text=True)
    return res.stdout.strip() or "uncommitted"


def _read_doc(rel_path: str) -> str:
    p = ROOT / rel_path
    if not p.is_file():
        return ""
    text = p.read_text(encoding="utf-8", errors="ignore").strip()
    # Rewrite root repository Markdown links into GitHub Wiki page links
    rewrites = {
        "(AGENTS.md)": "(Developer-Guide)",
        "(ARCHITECTURE.md)": "(System-Architecture)",
        "(SECURITY.md)": "(Security-Architecture)",
        "(FORENSIC_METHODOLOGY.md)": "(Digital-Forensics-Methodology)",
        "(AI_GOVERNANCE.md)": "(AI-Governance)",
        "(DEPLOYMENT.md)": "(Deployment-Overview)",
        "(TESTING.md)": "(Testing-Strategy)",
        "(CONTRIBUTING.md)": "(Contribution-Guide)",
        "(ROADMAP.md)": "(Roadmap)",
        "(EVIDENCE_SCHEMA.md)": "(Database-Architecture)",
        "(CHAIN_OF_CUSTODY.md)": "(Security-Architecture)",
        "(LAB_SETUP.md)": "(Installation-Guide)",
        "(CODE_OF_CONDUCT.md)": f"({REPO_URL}/blob/main/CODE_OF_CONDUCT.md)",
        "(MAINTAINERS.md)": "(Developer-and-Maintainer)",
    }
    for old, new in rewrites.items():
        text = text.replace(old, new)
    # Rewrite relative repo file links so they resolve from the separate GitHub Wiki repository
    for prefix in ("docs/", "services/", "tests/", "infra/", "tools/", "database/", "contracts/", "apps/", "datasets/", ".github/"):
        text = text.replace(f"]({prefix}", f"]({REPO_URL}/blob/main/{prefix}")
    return text


def _meta_header(title: str, summary: str, audience: str, status: str, validation: str, commit: str, parent: str = "Home") -> str:
    return (
        f"[Home](Home) &rsaquo; [{parent}]({parent}) &rsaquo; **{title}**\n\n"
        f"# {title}\n\n"
        f"> {summary}\n\n"
        "| Document Information | Details |\n"
        "| :--- | :--- |\n"
        f"| **Audience** | {audience} |\n"
        f"| **Implementation Status** | {status} |\n"
        f"| **Validation Level** | {validation} |\n"
        f"| **Last Verified** | 2026-12-11 |\n"
        f"| **Reference Commit** | `{commit}` |\n\n"
        "---\n\n"
    )


def _img(filename: str, alt: str, caption: str) -> str:
    url = f"{RAW_BASE}/docs/assets/screenshots/{filename}"
    return f"![{alt}]({url})\n\n*{caption}*\n"


def _build_api_reference_body() -> str:
    spec_path = ROOT / "contracts" / "openapi.json"
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    lines = [
        "## Overview\n",
        "All mutating endpoints require an `Idempotency-Key` header (`8–128` characters) and return RFC 9457 `application/problem+json` errors with `request_id`. Non-members of a case receive `404 Not Found` (preventing case UUID enumeration); insufficient roles within an authorised case receive `403 Forbidden`.\n",
        "## Implemented REST Endpoints\n",
        "| Method | Path | Summary | Auth / Role |\n",
        "| :--- | :--- | :--- | :--- |\n",
    ]
    # Live runtime routes implemented in FastAPI (including security-posture & report export)
    extra_routes = [
        ("GET", "/healthz", "Public liveness probe (no sensitive telemetry)", "Public"),
        ("GET", "/readyz", "Database readiness probe (`SELECT 1`)", "Public"),
        ("GET", "/api/v1/system/security-posture", "Truthful runtime security telemetry (DB engine, RLS/pg_class, vault, Ed25519 key ID, AI policy)", "Authenticated Bearer JWT"),
        ("GET", "/api/v1/methods", "Forensic Method Validation Register with real host status", "Public / Member"),
        ("GET", "/api/v1/cases/{case_id}/reports/{report_id}/export", "Export signed report (`json`, `markdown`, `html`, `pdf`, `docx`)", "Case Member"),
        ("GET", "/api/v1/cases/{case_id}/graph", "Case-scoped entity nodes and artefact-cited edges", "Case Member"),
        ("GET", "/api/v1/cases/{case_id}/ai/policy", "Inspect per-case AI governance policy", "Case Member"),
        ("POST", "/api/v1/cases/{case_id}/ai/policy", "Update per-case cloud AI policy (requires global flag too)", "Case Owner"),
    ]
    seen: set[tuple[str, str]] = set()
    for method, path, summary, role in extra_routes:
        lines.append(f"| `{method}` | `{path}` | {summary} | {role} |\n")
        seen.add((method, path))

    for path, ops in spec.get("paths", {}).items():
        for method, meta in ops.items():
            m_up = method.upper()
            if m_up not in ("GET", "POST", "PUT", "PATCH", "DELETE"):
                continue
            full_path = f"/api/v1{path}" if not path.startswith("/api/") else path
            if (m_up, full_path) in seen:
                continue
            summary = str(meta.get("summary", meta.get("operationId", "Endpoint"))).replace("|", "\\|")
            lines.append(f"| `{m_up}` | `{full_path}` | {summary} | Bearer JWT (RBAC enforced) |\n")

    lines.append(
        "\n## Canonical Contract Source\n\n"
        f"- OpenAPI 3.1 Specification: [`contracts/openapi.json`]({REPO_URL}/blob/main/contracts/openapi.json)\n"
        f"- Route Implementations: [`services/api/app/routes/`]({REPO_URL}/tree/main/services/api/app/routes)\n"
    )
    return "".join(lines)


def generate_all() -> dict[str, Any]:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    commit = _git_short_sha()
    reg = json.loads((ROOT / "docs" / "validation" / "validation-register.json").read_text(encoding="utf-8"))
    shot_manifest = json.loads((ROOT / "docs" / "assets" / "screenshots" / "manifest.json").read_text(encoding="utf-8"))
    shots: list[dict[str, Any]] = shot_manifest.get("screenshots", [])
    shot_count = len(shots)

    pytest_local = reg["test_suite"]["backend_pytest_local"]
    test_summary = f"`{pytest_local['passed']} passed, {pytest_local['skipped']} skipped`"

    pages: dict[str, str] = {}

    # 1. _Sidebar.md
    pages["_Sidebar.md"] = (
        "## ForensicNexus\n"
        "- [Home](Home)\n"
        "- [Product Overview](Product-Overview)\n"
        "- [Application Showcase](Application-Showcase)\n"
        "- [Features & Capabilities](Features-and-Capabilities)\n"
        "- [Project Maturity](Project-Maturity)\n"
        "- [Glossary](Glossary)\n\n"
        "## Getting Started\n"
        "- [System Requirements](System-Requirements)\n"
        "- [Installation Guide](Installation-Guide)\n"
        "- [Configuration Guide](Configuration-Guide)\n"
        "- [Quick Start](Quick-Start)\n"
        "- [First Investigation](First-Investigation)\n\n"
        "## Investigator Handbook\n"
        "- [Case Management](Case-Management)\n"
        "- [Evidence Vault & DNA](Evidence-Vault)\n"
        "- [Investigation Canvas](Investigation-Canvas)\n"
        "- [Forensic Studios](Forensic-Studios)\n"
        "- [Temporal Intelligence](Temporal-Intelligence)\n"
        "- [Entity Intelligence Graph](Entity-Intelligence-Graph)\n"
        "- [Nexus Copilot](Nexus-Copilot)\n"
        "- [Custody Ledger](Custody-Ledger)\n"
        "- [Report Studio & Verification](Report-Studio)\n\n"
        "## Engineering & Forensics\n"
        "- [Forensics Methodology](Digital-Forensics-Methodology)\n"
        "- [System Architecture](System-Architecture)\n"
        "- [API Reference](API-Reference)\n"
        "- [Database Architecture](Database-Architecture)\n"
        "- [Security Architecture](Security-Architecture)\n"
        "- [AI Governance & Evaluation](AI-Governance)\n\n"
        "## Operations\n"
        "- [Deployment Overview](Deployment-Overview)\n"
        "- [Monitoring & Posture](Monitoring-and-Observability)\n"
        "- [Backup & Disaster Recovery](Backup-and-Disaster-Recovery)\n"
        "- [Troubleshooting](Troubleshooting)\n\n"
        "## Validation & Cases\n"
        "- [Testing Strategy](Testing-Strategy)\n"
        "- [Case Study Library](Case-Study-Index)\n"
        "- [Release Acceptance (G-01–G-18)](Release-Acceptance)\n"
        "- [Known Limitations](Known-Limitations)\n\n"
        "## Project\n"
        "- [Developer Guide](Developer-Guide)\n"
        "- [Roadmap](Roadmap)\n"
        "- [Contributing](Contribution-Guide)\n"
        "- [Developer & Maintainer](Developer-and-Maintainer)\n"
    )

    # 2. _Footer.md
    pages["_Footer.md"] = (
        "**ForensicNexus — NEXUS Evidence Intelligence Studio**  \n"
        "*Acquire. Preserve. Analyse. Reconstruct. Prove. · Evidence Before Intelligence. Verification Before Conclusion.*  \n"
        "Designed and Developed by **ANAND BINU ARJUN (ABARJUN.ONLINE)** · "
        "[Website](https://abarjun.online) · [GitHub](https://github.com/AnandBinuArjun) · "
        "[Contact](mailto:anandbinuarjun@zohomail.eu) · Apache License 2.0\n"
    )

    # 3. Home.md
    pages["Home.md"] = (
        f"![ForensicNexus — NEXUS Evidence Intelligence Studio]({RAW_BASE}/docs/assets/branding/forensicnexus-banner.svg)\n\n"
        f"[![ForensicNexus CI]({REPO_URL}/actions/workflows/ci.yml/badge.svg)]({REPO_URL}/actions/workflows/ci.yml) "
        f"[![Documentation QA]({REPO_URL}/actions/workflows/documentation.yml/badge.svg)]({REPO_URL}/actions/workflows/documentation.yml) "
        f"[![Live Lab Validation]({REPO_URL}/actions/workflows/forensic-validation.yml/badge.svg)]({REPO_URL}/actions/workflows/forensic-validation.yml) "
        "![Licence](https://img.shields.io/badge/Licence-Apache--2.0-0F766E?style=flat-square) "
        "![Release](https://img.shields.io/badge/Release-v0.1.0--alpha-2563EB?style=flat-square)\n\n"
        "Welcome to the official **ForensicNexus — NEXUS Evidence Intelligence Studio** knowledge base.\n\n"
        "ForensicNexus is an open-source, evidence-first Digital Forensics and Incident Response (DFIR) platform engineered for cryptographic evidence preservation, reproducible isolated analysis, strict timestamp-preserving timelines, provenance-cited entity graphs, local-first AI governance, and offline-verifiable Ed25519-signed forensic reporting.\n\n"
        "> **Project Maturity Notice (`v0.1.0-alpha` — Not Production-Ready):**  \n"
        f"> Reference commit `{commit}` · Local backend suite: {test_summary} · Live browser session-isolation regression: **PASSED (`8/8`)** · `npm audit`: **`0` vulnerabilities** · Verified screenshots: **`{shot_count}`**.  \n"
        "> External reference datasets (NIST CFReDS / Digital Corpora), Volatility 3 memory validation (`Case 03`), 100-scenario multi-model live Ollama evaluation, full Linux staging/DR drills, and independent human review (`G-11`) remain open. See [Project Maturity](Project-Maturity) and [Release Acceptance](Release-Acceptance).\n\n"
        "## Application Showcase\n\n"
        + _img("02-dashboard.png", "ForensicNexus Investigation Command Centre", "Investigation Command Centre — live OIDC session, operational KPIs, 7-stage DFIR lifecycle, and live forensic engine availability.")
        + "\n"
        + _img("03-case-workspace.png", "ForensicNexus Three-Panel Investigation Canvas", "Three-Panel Investigation Canvas — Evidence Tree, Acquisition Wizard, Paginated Read-Only Hex Explorer, Evidence DNA, and Trust Lens.")
        + "\nExplore all **" + str(shot_count) + " genuine screenshots** in the [Application Showcase](Application-Showcase).\n\n"
        "## Start Here (Role-Based Paths)\n\n"
        "| Role | Recommended Path |\n"
        "| :--- | :--- |\n"
        "| **First-Time Users** | [Product Overview](Product-Overview) &rarr; [Quick Start](Quick-Start) &rarr; [First Investigation](First-Investigation) |\n"
        "| **DFIR Investigators** | [Case Management](Case-Management) &rarr; [Evidence Vault](Evidence-Vault) &rarr; [Investigation Canvas](Investigation-Canvas) &rarr; [Report Studio](Report-Studio) |\n"
        "| **Security Engineers** | [Security Architecture](Security-Architecture) &rarr; [Monitoring & Posture](Monitoring-and-Observability) &rarr; [AI Governance](AI-Governance) |\n"
        "| **System Administrators** | [System Requirements](System-Requirements) &rarr; [Deployment Overview](Deployment-Overview) &rarr; [Backup & Disaster Recovery](Backup-and-Disaster-Recovery) |\n"
        "| **Developers & Researchers** | [System Architecture](System-Architecture) &rarr; [API Reference](API-Reference) &rarr; [Developer Guide](Developer-Guide) &rarr; [Case Study Library](Case-Study-Index) |\n\n"
        "## Evidence-First Investigation Lifecycle\n\n"
        "```mermaid\n"
        "flowchart LR\n"
        "    A[Written Authority & Case] --> B[Streaming Acquisition]\n"
        "    B --> C[SHA-256 Verification & WORM Lock]\n"
        "    C --> D[Isolated --network=none Examination]\n"
        "    D --> E[Artefacts, Timeline & Entity Graph]\n"
        "    E --> F[Cited Finding & Independent Review]\n"
        "    F --> G[Ed25519-Signed Report & Offline Verify]\n"
        "```\n\n"
        "See [System Architecture](System-Architecture) for the four-zone trust boundary diagram.\n\n"
        "## Attribution\n\n"
        "**ANAND BINU ARJUN (ABARJUN.ONLINE)** · [abarjun.online](https://abarjun.online) · [anandbinuarjun@zohomail.eu](mailto:anandbinuarjun@zohomail.eu) · Apache License 2.0\n"
    )

    # 4. Product & Showcase Pages
    pages["Product-Overview.md"] = (
        _meta_header("Product Overview", "Purpose, evidence-first philosophy, and target users of ForensicNexus.", "All users", "Implemented (v0.1.0-alpha)", "Unit, CI & Laboratory Validated", commit)
        + "## Why ForensicNexus Exists\n\n"
        "Conventional incident response dashboards frequently blend mutable logs, unverified alerts, and opaque AI summaries. ForensicNexus separates four immutable layers:\n\n"
        "1. **Original Evidence:** Read-only raw bytes verified by SHA-256 and protected by S3 Object Lock (`COMPLIANCE`) or development `LocalDevVault` (`0444`).\n"
        "2. **Extracted Artefacts:** Append-only structured records linked to exact source locators, adapter versions, and run IDs.\n"
        "3. **Timeline Observations:** Verbatim `original_time` preserved alongside nullable `utc_time` and explicit missing-timezone flags.\n"
        "4. **Verified Findings & Signed Reports:** Human-authored assertions with mandatory artefact citations, independent peer review (`reviewer != author`), Ed25519 signatures, and offline CLI verification.\n\n"
        "## Core Engineering Principles\n\n"
        "- **Evidence Before Intelligence.**\n"
        "- **Verification Before Conclusion.**\n"
        "- **Security Before Convenience.**\n"
        "- **Zero Telemetry by Default.**\n\n"
        "## Related Documentation\n\n"
        "- [Application Showcase](Application-Showcase)\n"
        "- [Features & Capabilities](Features-and-Capabilities)\n"
        "- [Project Maturity](Project-Maturity)\n"
    )

    showcase_rows = [
        _meta_header("Application Showcase", f"Complete gallery of all {shot_count} genuine application screenshots captured from the live Next.js 16.5.1 + FastAPI stack.", "Investigators, Evaluators, Designers", "Implemented", "SHA-256 Manifest Verified", commit),
        f"Every screenshot below is captured from the live running application seeded with authorised synthetic laboratory cases (`LAB-2026-001` & `LAB-2026-002`) and verified against [`docs/assets/screenshots/manifest.json`]({REPO_URL}/blob/main/docs/assets/screenshots/manifest.json).\n\n",
    ]
    for entry in shots:
        fname = entry["file"]
        route = entry.get("route", "/")
        vp = entry.get("viewport", "1920x1080")
        sha = str(entry.get("sha256", ""))[:16]
        title = fname.replace(".png", "").replace("-", " ").title()
        showcase_rows.append(
            f"### {title}\n"
            f"- **Route:** `{route}` · **Viewport:** `{vp}` · **SHA-256:** `{sha}...`\n\n"
            + _img(fname, f"ForensicNexus {title}", f"{title} (`{route}`, `{vp}`)")
            + "\n"
        )
    pages["Application-Showcase.md"] = "".join(showcase_rows)

    pages["Features-and-Capabilities.md"] = (
        _meta_header("Features and Capabilities", "Domain-by-domain capability and validation maturity matrix.", "All users", "Implemented / Partial / Blocked", "Tracked in validation-register.json", commit)
        + _read_doc("docs/CAPABILITIES.md")
    )

    pages["Project-Maturity.md"] = (
        _meta_header("Project Maturity", "Transparent assessment of current v0.1.0-alpha capabilities, validation status, and release boundaries.", "Evaluators, Maintainers, Reviewers", "v0.1.0-alpha", "Not Production-Ready", commit)
        + "## Current Release Classification\n\n"
        f"- **Version:** `{reg['release_version']}` (`{reg['release_classification']}`)\n"
        f"- **Local Backend Suite:** {test_summary}\n"
        f"- **Live CI Runs:** Main CI `{reg['ci_workflows']['main_ci']}`, Docs QA `{reg['ci_workflows']['documentation_qa']}`, Live Lab `{reg['ci_workflows']['live_lab_validation']}`\n"
        "- **Live Browser Session Isolation Regression:** **PASSED (`8/8` checks)**\n"
        "- **Frontend Supply Chain (`npm audit`):** **`0` vulnerabilities**, `22` pinned SBOM components\n\n"
        "## What Is NOT Yet Claimed\n\n"
        "- Not formally accredited (ISO/IEC 17025 / UK FSR Code are design alignment targets only).\n"
        "- No automatic legal admissibility claim.\n"
        "- Volatility 3 memory forensics (`Case 03`), external NIST CFReDS/Digital Corpora reference datasets, full Linux TLS/OIDC staging deployment, full-platform DR, and independent human sign-off (`G-11`) remain open.\n\n"
        "See [Release Acceptance](Release-Acceptance) and [Known Limitations](Known-Limitations).\n"
    )

    pages["Glossary.md"] = (
        _meta_header("Glossary", "Standardised DFIR, cryptographic, and platform terminology used across ForensicNexus.", "All users", "Active Reference", "Maintained", commit)
        + _read_doc("docs/GLOSSARY.md")
    )

    # 5. Getting Started Pages
    pages["System-Requirements.md"] = (
        _meta_header("System Requirements", "Tested development prerequisites and recommended Linux laboratory specifications.", "Administrators, Developers", "Active Reference", "Verified on Windows & Ubuntu 24.04 CI", commit)
        + "## Tested Development Minimums\n\n"
        "| Component | Tested Requirement |\n"
        "| :--- | :--- |\n"
        "| **OS** | Linux (Ubuntu 24.04 LTS / CI verified) or Windows 11 (local dev) |\n"
        "| **Python** | Python `3.12+` |\n"
        "| **Node.js** | Node.js `22+` (`Next.js 16.5.1`, `TypeScript 5.7.3`) |\n"
        "| **Database** | SQLite (dev only) or PostgreSQL `16` (required for `FORCE ROW LEVEL SECURITY`) |\n"
        "| **Storage** | `LocalDevVault` (dev only) or S3 Object Lock (`COMPLIANCE` mode, RustFS/MinIO/S3) |\n\n"
        "## Recommended Full Laboratory Specifications\n\n"
        "- **CPU:** 8+ cores\n"
        "- **Memory:** 32 GiB RAM (for Docker forensic containers + local Ollama inference)\n"
        "- **Storage:** 250+ GiB SSD\n"
        "- **Container Engine:** Docker Engine + Docker Compose v2\n"
    )

    pages["Installation-Guide.md"] = (
        _meta_header("Installation Guide", "Verified local development and Docker laboratory installation procedures.", "Developers, Investigators, Administrators", "Implemented", "Tested locally & in CI", commit)
        + _read_doc("LAB_SETUP.md")
    )

    pages["Configuration-Guide.md"] = (
        _meta_header("Configuration Guide", "Environment variables, fail-fast production guards, and security settings.", "Administrators, DevSecOps", "Implemented", "Unit & CI Validated", commit)
        + "## Core Environment Variables (`services/api/app/config.py`)\n\n"
        "| Variable | Default (Dev) | Production Requirement |\n"
        "| :--- | :--- | :--- |\n"
        "| `ENVIRONMENT` | `development` | `production` (triggers fail-fast security validator) |\n"
        "| `DATABASE_URL` | `sqlite+aiosqlite:///./.forensicnexus_dev.db` | PostgreSQL 16 (`postgresql+asyncpg://...`) |\n"
        "| `AUTH_MODE` | `dev_local_jwks` | `oidc` (with `OIDC_ISSUER`, `OIDC_AUDIENCE`, `OIDC_JWKS_URL`) |\n"
        "| `VAULT_BACKEND` | `local_worm` | `s3` (with `S3_ENDPOINT`, bucket Object Lock Compliance Mode) |\n"
        "| `KMS_KEY_ID` | `local-ed25519-v1` | Persistent KMS/HSM key identifier |\n"
        "| `CLOUD_AI_ENABLED` | `false` | `false` (external cloud AI disabled by default) |\n"
        "| `OLLAMA_BASE_URL` | `\"\"` (unset) | Local Ollama URL (e.g. `http://127.0.0.1:11434`) |\n"
        "| `NEXT_PUBLIC_API_BASE_URL` | `http://127.0.0.1:8000` | HTTPS reverse-proxy API URL |\n"
    )

    pages["Quick-Start.md"] = (
        _meta_header("Quick Start", "Get ForensicNexus running locally in under five minutes.", "All users", "Implemented", "Tested", commit)
        + _read_doc("docs/getting-started/QUICK_START.md")
    )

    pages["First-Investigation.md"] = (
        _meta_header("First Investigation", "Step-by-step walkthrough from OIDC sign-in to Ed25519-signed report verification.", "Investigators, Evaluators", "Implemented", "Laboratory Validated", commit)
        + "## End-to-End Walkthrough (Authorised Synthetic Lab)\n\n"
        "1. **Authenticate:** Sign in via the OIDC portal (`/`). Tokens are stored in `sessionStorage` only and purged automatically on Sign Out or HTTP `401`.\n"
        "2. **Create Case:** Provide Title, Written Authority, Authorised Scope, and Retention Days.\n"
        "3. **Acquire Evidence:** Open the Case Workspace (`/cases/[caseId]`), upload an evidence file in **Evidence & Hex** — SHA-256 is computed client-side, streamed into quarantine, and verified server-side.\n"
        "4. **Inspect Bytes & Provenance:** Examine the paginated **Read-Only Hexadecimal Explorer** and right-hand **Trust Lens** + **Evidence DNA**.\n"
        "5. **Queue Forensic Method:** Open **Jobs & Runs**, select verified evidence and an allowlisted adapter (e.g. `windows.evtx` or `cloud.audit`).\n"
        "6. **Reconstruct Timeline & Graph:** Inspect **Timeline** (toggling Original vs Normalised UTC) and **Entity Graph**.\n"
        "7. **Draft Finding & Peer Review:** Draft a cited finding in **Findings & Reports**; have a second distinct reviewer (`reviewer != author`) approve it.\n"
        "8. **Generate & Verify Signed Report:** Export JSON, Markdown, HTML, PDF, or DOCX and verify offline:\n\n"
        "```bash\n"
        "python tools/verify_report.py --report exported_report.json --document exported_report.pdf\n"
        "```\n"
    )

    # 6. Investigator Handbook Pages
    pages["Case-Management.md"] = (
        _meta_header("Case Management", "Multi-tenant case creation, written authority, RBAC memberships, and audit trails.", "Investigators, Case Owners, Auditors", "Implemented", "CI & Browser Validated", commit)
        + _img("02-dashboard.png", "Command Centre Case Management", "Investigation Command Centre with status filtering, full UUID copy chips, and case creation.")
        + "\n"
        + _img("13-case-admin.png", "Case Administration RBAC and Audit Log", "Case Administration tab managing 5 RBAC roles and append-only case audit records.")
        + "\n## Case Roles\n\n"
        "- `owner`: Governance, membership grants, legal holds, disposition, signed reports.\n"
        "- `custodian`: Evidence reserve, streaming upload, finalisation, custody transfers.\n"
        "- `examiner`: Queue allowlisted runs, inspect read-only previews, draft findings, query local AI.\n"
        "- `reviewer`: Independently approve/reject findings (`reviewer != author`).\n"
        "- `auditor`: Read custody chains and audit trails (blocked from raw `/preview` by default).\n"
    )

    pages["Evidence-Vault.md"] = (
        _meta_header("Evidence Vault, Evidence DNA & Trust Lens", "Two-phase streaming acquisition, SHA-256 verification, Evidence DNA, Trust Lens, and paginated Hex Explorer.", "Custodians, Examiners", "Implemented", "CI & Browser Validated", commit)
        + _img("03-case-workspace.png", "Evidence Vault, Hex Explorer, and Trust Lens", "Evidence Acquisition Wizard, Case Evidence Vault, Paginated Read-Only Hex Explorer, Evidence DNA, and Trust Lens.")
        + "\n## Storage Distinction (Critical)\n\n"
        "- **Production (`S3ObjectLockVault`):** S3-compatible bucket with Object Lock `COMPLIANCE` mode and version-pinned reads.\n"
        "- **Development (`LocalDevVault`):** Local filesystem `0444` read-only staging — **not** compliance-mode WORM storage.\n\n"
        "## Evidence DNA Disclaimer\n\n"
        "Evidence DNA (`apps/web/src/components/EvidenceDNA.tsx`) renders deterministic visual bars derived from the evidence SHA-256 digest to aid rapid human recognition. It is a **visual representation only** and never replaces the full 64-character SHA-256 digest shown immediately beneath it.\n"
    )

    pages["Investigation-Canvas.md"] = (
        _meta_header("Investigation Canvas", "Three-panel forensic workbench with collapsible Evidence Tree, central examination studios, and Trust Lens.", "Investigators", "Implemented", "8-Viewport Responsive Verified", commit)
        + "## Layout & Ergonomics\n\n"
        "- **Left Panel:** Evidence Tree, live Method Register snapshot, and case-scoped local Session Notes.\n"
        "- **Central Panel:** 8 examination tabs (`Evidence & Hex`, `Custody Ledger`, `Jobs & Runs`, `Timeline`, `Findings & Reports`, `Entity Graph`, `Nexus Copilot`, `Case Admin`) with Focus Mode toggle.\n"
        "- **Right Panel:** Persistent **Trust Lens** displaying Evidence DNA, SHA-256, acquisition tool/authority, storage protection, legal hold, and custody chain status.\n"
        "- **Themes & Density:** Carbon Dark, Platinum Light, High Contrast, plus Comfortable and Compact workspace densities.\n\n"
        + _img("09-light-theme.png", "Platinum Light Theme Investigation Canvas", "Investigation Canvas rendered in Platinum Light theme.")
    )

    pages["Forensic-Studios.md"] = (
        _meta_header("Specialist Forensic Studios", "Live Method Validation Register and allowlisted sandboxed execution across 9 forensic disciplines.", "Examiners, DFIR Specialists", "Implemented (with honest Blocked disclosures)", "CI & Browser Validated", commit)
        + _img("14-forensic-studios.png", "Specialist Forensic Studios and Method Register", "Live GET /api/v1/methods register explicitly separating validated, unvalidated, and blocked engines.")
        + "\n"
        + _img("04-jobs-runs.png", "Forensic Jobs Console", "Allowlisted method execution queue and extracted artefacts payload inspector.")
        + "\nAll adapters execute with `shell=False` and read-only evidence mounts. Blocked methods (such as `memory.volatility3`) are never disguised as operational.\n"
    )

    pages["Temporal-Intelligence.md"] = (
        _meta_header("Temporal Intelligence", "Multi-source timeline reconstruction preserving verbatim timestamps and timezone uncertainty.", "Investigators", "Implemented", "Laboratory & Browser Validated", commit)
        + _img("05-investigation-timeline.png", "Temporal Intelligence Explorer", "Chronological event spine with Original vs Normalised UTC toggle, bookmarking, and accessible table view.")
        + "\n## Timezone Integrity Rule (`FN-05`)\n\n"
        "ForensicNexus preserves `original_time` verbatim. When a source timestamp lacks an explicit timezone offset, `utc_time` remains `null` and `uncertainty.missing_timezone` is flagged (`Missing TZ (Not Assumed)`). Ambiguous timestamps are never silently coerced to UTC.\n"
    )

    pages["Entity-Intelligence-Graph.md"] = (
        _meta_header("Entity Intelligence Graph", "Interactive artefact-backed relationship graph with Focus Mode, Node Inspector, and accessible table.", "Investigators, Analysts", "Implemented", "Browser Validated", commit)
        + _img("07-entity-graph.png", "NEXUS Entity Intelligence Graph", "Theme-aware SVG relationship graph separating observed (solid) from inferred (dashed) edges alongside an accessible provenance table.")
        + "\nEvery edge cites an immutable extracted artefact UUID. No synthetic or decorative edges are ever fabricated.\n"
    )

    pages["Nexus-Copilot.md"] = (
        _meta_header("Nexus Copilot", "Local-first, case-scoped AI drafting assistant with mandatory citations, redaction, and human verification.", "Examiners, Security Engineers", "Implemented (Draft Only)", "Unit & CI Smoke Tested", commit)
        + _img("08-ai-assistant.png", "Nexus Copilot Local-First AI Assistant", "AI Amethyst local-first workspace with bounded artefact selector, redaction preview, and draft_unverified governance boundary.")
        + "\n- External cloud AI is disabled by default (`CLOUD_AI_ENABLED=false`).\n"
        "- All responses carry `status: draft_unverified` and `human_review_required: true`.\n"
        "- AI has zero write, execution, deletion, or finding-approval permissions.\n"
    )

    pages["Custody-Ledger.md"] = (
        _meta_header("Custody Ledger", "Append-only RFC 8785 JCS + SHA-256 hash chain, Ed25519 signatures, external checkpoints, and legal holds.", "Custodians, Auditors, Reviewers", "Implemented", "Cryptographically Verified", commit)
        + _img("12-custody-ledger.png", "Connected Cryptographic Custody Ledger", "Visual connected custody chain displaying prev_hash, event_hash, Ed25519 signatures, key IDs, and external checkpoints.")
        + "\nSee [Chain of Custody](Security-Architecture) for cryptographic specification and offline verification (`python tools/verify_manifest.py`).\n"
    )

    pages["Report-Studio.md"] = (
        _meta_header("Report Studio & Offline Verification", "Cited findings, independent peer review, Ed25519-signed reports, and 5 export formats.", "Investigators, Reviewers, Case Owners", "Implemented", "Unit & Browser Verified", commit)
        + _img("06-findings-reports.png", "Findings and Forensic Report Studio", "Draft cited findings, independent peer-review queue, and Ed25519-signed report certificates with JSON, Markdown, HTML, PDF, and DOCX exports.")
        + "\n## Offline Verification Commands\n\n"
        "```bash\n"
        "python tools/verify_manifest.py --manifest exported_custody_manifest.json --evidence evidence_copy.bin\n"
        "python tools/verify_report.py --report exported_report.json --document exported_report.pdf\n"
        "```\n"
    )

    # 7. Engineering & Forensics Pages
    pages["Digital-Forensics-Methodology.md"] = (
        _meta_header("Digital Forensics Methodology", "Evidence lifecycle, method register, error handling, and standards alignment.", "DFIR Investigators, Reviewers", "Active Standard", "Aligned (Not Accredited)", commit)
        + _read_doc("FORENSIC_METHODOLOGY.md")
    )

    pages["System-Architecture.md"] = (
        _meta_header("System Architecture", "Four-zone trust boundary architecture covering Next.js, FastAPI, PostgreSQL 16, S3 Object Lock, and isolated parser sandboxes.", "Architects, Developers, Security Engineers", "Implemented", "CI & Local Verified", commit)
        + f"![ForensicNexus Four-Zone Trust Boundary Architecture]({RAW_BASE}/docs/assets/diagrams/platform-architecture.svg)\n\n"
        + _read_doc("ARCHITECTURE.md")
    )

    pages["API-Reference.md"] = (
        _meta_header("API Reference", "Authoritative REST API endpoints derived from contracts/openapi.json and live FastAPI routes.", "Developers, Integrators", "Implemented", "Contract & Integration Tested", commit)
        + _build_api_reference_body()
    )

    pages["Database-Architecture.md"] = (
        _meta_header("Database Architecture & Evidence Schema", "PostgreSQL 16 schema, FORCE ROW LEVEL SECURITY policies, append-only triggers, and evidence data model.", "Database & Backend Engineers", "Implemented", "CI PostgreSQL 16 Validated", commit)
        + _read_doc("EVIDENCE_SCHEMA.md")
    )

    pages["Security-Architecture.md"] = (
        _meta_header("Security Architecture & Chain of Custody", "Threat model, OIDC/RBAC, FORCE RLS, session isolation, Object Lock, Ed25519 custody, and responsible disclosure.", "Security Engineers, Auditors", "Implemented", "CI & Browser Security Verified", commit)
        + _read_doc("SECURITY.md")
        + "\n\n---\n\n"
        + _read_doc("docs/audits/APPLICATION_SECURITY_REVIEW.md")
    )

    pages["AI-Governance.md"] = (
        _meta_header("AI Governance & Evaluation", "Local-first AI boundaries, strict scenario-level release gates, and 100-scenario evaluation dataset v1.0.0.", "AI Security Engineers, Reviewers", "Implemented", "Unit & CI Smoke Tested", commit)
        + _read_doc("AI_GOVERNANCE.md")
        + "\n\n---\n\n"
        + _read_doc("docs/validation/AI_EVALUATION_RESULTS.md")
    )

    # 8. Operations Pages
    pages["Deployment-Overview.md"] = (
        _meta_header("Deployment Overview", "Local development, Docker Compose laboratory, and Linux production deployment topology.", "Administrators, DevSecOps", "Documented / Lab Tested", "Full Linux Prod Drill Pending", commit)
        + _read_doc("DEPLOYMENT.md")
    )

    pages["Monitoring-and-Observability.md"] = (
        _meta_header("Monitoring, System Health & Truthful Security Posture", "Public liveness/readiness probes and authenticated runtime security telemetry.", "Operators, Security Engineers", "Implemented", "Unit & Live Browser Verified", commit)
        + _img("15-system-health.png", "System Health and Runtime Security Posture", "System Health view rendering live /healthz, /readyz, and GET /api/v1/system/security-posture controls.")
        + "\n## Telemetry Endpoints\n\n"
        "- `GET /healthz` (public): Liveness probe only.\n"
        "- `GET /readyz` (public): Database connectivity probe (`SELECT 1`).\n"
        "- `GET /api/v1/system/security-posture` (authenticated): Inspects live DB engine, PostgreSQL `pg_class`/`pg_roles` RLS (or honestly reports `UNAVAILABLE` on SQLite), storage backend (`LocalDevVault` vs S3), active Ed25519 key ID (never private keys), Ollama reachability, and audit table availability.\n"
    )

    pages["Backup-and-Disaster-Recovery.md"] = (
        _meta_header("Backup and Disaster Recovery", "PostgreSQL backup/restore drill evidence and full-platform recovery runbook.", "Operators, SREs", "Partial (DB DR in CI)", "Full-Platform DR Pending Staging", commit)
        + _read_doc("docs/RECOVERY_PROCEDURE.md")
    )

    pages["Troubleshooting.md"] = (
        _meta_header("Troubleshooting", "Diagnostic commands and safe remediation steps for common setup, auth, vault, and engine errors.", "Operators, Developers, Investigators", "Active Reference", "Maintained", commit)
        + _read_doc("docs/TROUBLESHOOTING.md")
    )

    # 9. Validation & Case Studies
    pages["Testing-Strategy.md"] = (
        _meta_header("Testing Strategy & Automated Results", "Backend, PostgreSQL RLS, Object Lock, sandbox, session isolation, multi-browser Playwright, and documentation QA.", "QA Engineers, Developers", "Implemented", f"{test_summary} locally + CI", commit)
        + _read_doc("TESTING.md")
    )

    pages["Case-Study-Index.md"] = (
        _meta_header("Forensic Case Study Library", "Index of all 5 reproducible laboratory investigations (4 executed synthetic, 1 blocked Memory/Volatility 3).", "Investigators, Researchers", "4 Executed / 1 Blocked", "Synthetic Lab Validated", commit)
        + "| Case | Domain | Status | Page |\n"
        "| :--- | :--- | :--- | :--- |\n"
        "| **Case 01** | Windows Endpoint Forensics | **Executed (Synthetic Lab)** | [Case 01 — Windows Endpoint](Case-01-Windows-Endpoint) |\n"
        "| **Case 02** | Disk Forensics (FAT12 RAW + TSK) | **Executed (Lab + CI 3× TSK)** | [Case 02 — Disk Forensics](Case-02-Disk-Forensics) |\n"
        "| **Case 03** | Memory Forensics (Volatility 3) | **BLOCKED (Host/Dataset)** | [Case 03 — Memory Forensics](Case-03-Memory-Forensics) |\n"
        "| **Case 04** | Network & Email Forensics | **Executed (Synthetic Lab)** | [Case 04 — Network & Email](Case-04-Network-and-Email) |\n"
        "| **Case 05** | Cloud Forensics (AWS + Azure) | **Executed (Synthetic Lab)** | [Case 05 — Cloud Forensics](Case-05-Cloud-Forensics) |\n"
    )

    case_map = [
        ("Case-01-Windows-Endpoint.md", "Case 01 — Windows Endpoint Forensics", "docs/case-studies/CASE_01_WINDOWS_ENDPOINT_LAB.md"),
        ("Case-02-Disk-Forensics.md", "Case 02 — Disk Forensics", "docs/case-studies/CASE_02_DISK_FORENSICS.md"),
        ("Case-03-Memory-Forensics.md", "Case 03 — Memory Forensics (Blocked)", "docs/case-studies/CASE_03_MEMORY_FORENSICS.md"),
        ("Case-04-Network-and-Email.md", "Case 04 — Network and Email Forensics", "docs/case-studies/CASE_04_NETWORK_FORENSICS.md"),
        ("Case-05-Cloud-Forensics.md", "Case 05 — Cloud Forensics", "docs/case-studies/CASE_05_CLOUD_FORENSICS.md"),
    ]
    for fname, title, src in case_map:
        pages[fname] = (
            _meta_header(title, f"Reproducible laboratory case study sourced from {src}.", "DFIR Investigators, Reviewers", "Blocked" if "03" in fname else "Executed (Synthetic)", "Pending Independent Review", commit, parent="Case-Study-Index")
            + _read_doc(src)
        )

    pages["Release-Acceptance.md"] = (
        _meta_header("Release Acceptance Criteria (G-01 – G-18)", "Authoritative release gate assessment synchronised with docs/validation/validation-register.json.", "Maintainers, Independent Reviewers", "v0.1.0-alpha", "Tracked in validation-register.json", commit)
        + _read_doc("docs/RELEASE_ACCEPTANCE_CRITERIA.md")
    )

    pages["Known-Limitations.md"] = (
        _meta_header("Known Limitations & Remaining Blockers", "Transparent register of infrastructure, dataset, and independent-review blockers.", "All users", "Active Register", "Honest Disclosure", commit)
        + _read_doc("docs/audits/REMAINING_BLOCKERS.md")
    )

    # 10. Project & Community Pages
    pages["Developer-Guide.md"] = (
        _meta_header("Developer Guide & Forensic Adapter Rules", "Repository layout, strict coding standards, and safe adapter authoring rules.", "Contributors, Engineers", "Active Standard", "Enforced in CI", commit)
        + _read_doc("AGENTS.md")
    )

    pages["Roadmap.md"] = (
        _meta_header("Roadmap", "Completed v0.1.0-alpha milestones, active work, and planned capabilities.", "Community, Maintainers", "Active", "Maintained", commit)
        + _read_doc("ROADMAP.md")
    )

    pages["Contribution-Guide.md"] = (
        _meta_header("Contribution Guide", "How to contribute code, forensic adapters, tests, and documentation under Apache-2.0.", "Contributors", "Active", "Maintained", commit)
        + _read_doc("CONTRIBUTING.md")
    )

    pages["Developer-and-Maintainer.md"] = (
        _meta_header("Developer & Maintainer", "Official project creator, maintainer attribution, contact channels, and licence.", "All users", "Active", "Verified", commit)
        + "## Creator, Lead Developer & Maintainer\n\n"
        "**ANAND BINU ARJUN (ABARJUN.ONLINE)**  \n"
        "*Digital Forensics · Cybersecurity Engineering · Secure Software Development · AI-Assisted Security Engineering*\n\n"
        "- **Website:** https://abarjun.online\n"
        "- **Email:** [anandbinuarjun@zohomail.eu](mailto:anandbinuarjun@zohomail.eu)\n"
        "- **GitHub:** https://github.com/AnandBinuArjun\n"
        "- **Repository:** https://github.com/AnandBinuArjun/FORENSIC-NEXUS\n\n"
        "## Engineering Philosophy\n\n"
        "- **Acquire. Preserve. Analyse. Reconstruct. Prove.**\n"
        "- **Evidence Before Intelligence. Verification Before Conclusion.**\n\n"
        "## Licence\n\n"
        "Original ForensicNexus source code is licensed under the **Apache License 2.0** (`LICENSE`, `NOTICE`).\n"
    )

    page_records: list[dict[str, Any]] = []
    for fname, content in sorted(pages.items()):
        data = (content.rstrip() + "\n").encode("utf-8")
        (OUT_DIR / fname).write_bytes(data)
        page_records.append(
            {
                "file": fname,
                "bytes": len(data),
                "words": len(content.split()),
                "sha256": hashlib.sha256(data).hexdigest(),
            }
        )

    manifest = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "source_commit": commit,
        "output_dir": "docs/wiki/generated",
        "page_count": len(page_records),
        "screenshot_count_referenced": shot_count,
        "pages": page_records,
    }
    MANIFEST_OUT.write_bytes((json.dumps(manifest, indent=2) + "\n").encode("utf-8"))
    print(f"Generated {len(page_records)} GitHub Wiki pages -> {OUT_DIR} (commit={commit})")
    return manifest


if __name__ == "__main__":
    generate_all()
