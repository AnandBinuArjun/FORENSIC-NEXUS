[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Roadmap**

# Roadmap

> Completed v0.1.0-alpha milestones, active work, and planned capabilities.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Community, Maintainers |
| **Implementation Status** | Active |
| **Validation Level** | Maintained |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `93ca66f` |

---

# ForensicNexus Roadmap & Maturity Tracker

**Last Updated:** 2026-12-11  
**Reference Commit:** `93ca66fbf683d5dcda6b5321432af563c68f2398`  
**Current Classification:** **`v0.1.0-alpha` — Not Production-Ready**  
**Canonical Evidence Register:** [docs/validation/validation-register.json](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/validation/validation-register.json)

> ForensicNexus does not assign fabricated completion dates or claim production readiness while mandatory release gates remain open.

## 1. Completed & Verified (Automated / CI)

- **Core Control Plane & Security Hardening:** OIDC/RS256 JWKS auth migrated to `PyJWT==2.15.1` (resolving `python-jose` `GHSA-3qf3-8w2g-rqmx` algorithm-confusion CVE), canonical path-containment barriers in `LocalDevVault` (CodeQL `py/path-injection`), 5-role RBAC with `404` non-member masking, fail-closed production defaults (`G-19`, `G-20`, `G-21`), and `82 passed, 2 skipped` local backend tests (`pytest`).
- **Supply-Chain Security & SAST:** Dependabot (`pip` API/Worker/Docs, `npm`, `docker`, `github-actions`), `0` Dependabot alerts (`mkdocs-material==9.8.2`, `pymdown-extensions==13.1.2`), `security.yml` (`48852951316` — CodeQL, Bandit, `pip-audit`, `npm audit`, Gitleaks, Trivy), SHA-pinned GitHub Actions, vulnerability exception policy (`docs/security/vulnerability-exceptions.json`), fail-closed Cosign verification (`tools/verify_release.py`), `gh attestation verify`, and coordinated 4-image GHCR staging promotion (`release.yml`).
- **ForensicNexus Desktop (Tauri 2 Alpha Foundation):** Vite + TypeScript `@tauri-apps/api` IPC (`withGlobalTauri: false`), real HTTPS/TLS enterprise probes (`reqwest` + `rustls-tls`), Rust `RuntimeManager` with recursive SHA-256 sidecar verification & 256-bit loopback IPC token middleware, OS keyring credential protection, and Windows x64 NSIS/MSI CI + release workflows (`desktop-ci.yml`, `desktop-release.yml`).
- **PostgreSQL 16 `FORCE RLS` & S3 Object Lock `COMPLIANCE`:** Verified in GitHub Actions Linux CI (Run `48836411759` — 7/7 jobs passed, including 10 adversarial RLS checks and RustFS `1.0.7-glibc` `403` deletion block).
- **Isolated Forensic Sandbox:** `--network=none --read-only` container with `3×` deterministic YARA and Sleuth Kit repeatability verified in CI (Run `48836411759`).
- **Evidence Acquisition & Streaming Ingestion:** Two-phase streaming ingest verified at `1.01 MiB` peak Python heap on `1,024 MiB` (`318.03 MiB/s`).
- **Signed Forensic Reports & Offline Verifier:** JSON, Markdown, HTML, PDF, and DOCX exports with Ed25519 signatures and offline verification rejecting 1-byte tampering, wrong public keys, and revoked keys (`G-05`, `G-22`).
- **NEXUS Evidence Intelligence Studio UI:** Full Next.js 16.5.1 frontend (`0` TypeScript errors, `0` npm audit vulnerabilities), 15 SHA-256 verified screenshots, session-isolation browser regression (`8/8` checks), and 3-browser Playwright E2E (**Chromium, Firefox, WebKit**) passed in CI (Run `48836411759`).
- **Live Ollama 4-Scenario Smoke Test:** Passed on `qwen2.5:3b` in CI Live Lab Validation (Run `48836411911`) after adding server-side meta-abstention and excerpt-grounding guardrails.
- **Documentation Portal & GitHub Wiki:** Zero broken links, strict MkDocs Material build (`48834950791`), and 45-page GitHub Wiki published.

## 2. Implemented — Pending External Reference Validation

- **Synthetic Laboratory Investigations (`Cases 01, 02, 04, 05`):** Executed against synthetic fixtures; require external known-answer forensic datasets (NIST CFReDS / Digital Corpora) for ground-truth validation (`G-10`).
- **100-Scenario AI Evaluation Dataset (`datasets/ai_eval/v1.0.0`):** Versioned (`60` dev / `40` held-out) with SHA-256 manifest; requires multi-model live Ollama evaluation across capable hardware (`G-10`).
- **Unvalidated External Forensic Adapters:** `disk.libewf_info`, `timeline.plaso`, `host.dissect`, `network.zeek`, `network.tshark`, and `malware.capa` are implemented as allowlisted wrappers but **disabled by default in production (`403`)** until externally validated ([docs/PRODUCTION_SUPPORT_MATRIX.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/PRODUCTION_SUPPORT_MATRIX.md)).

## 3. Blocked (Infrastructure / External Datasets)

- **Case 03 — Volatility 3 Memory Forensics (`G-09`):** Blocked pending `vol` binary, OS symbol tables, and an authorised reference memory image. Disabled by default in production (`403`).
- **Full-Stack Linux Staging Deployment Drill (`G-15`):** Blocked pending an approved Ubuntu 24.04 LTS staging host for end-to-end TLS 1.3 + external OIDC IdP + S3 Object Lock (`docker-compose.prod.yml`) validation.
- **Full-Platform Disaster Recovery & Upgrade Drill (`G-16`, `G-23`):** PostgreSQL `pg_dump`/`psql` DR passed in CI; full-platform PostgreSQL + S3 Object Lock + KMS + OIDC restore with measured RPO/RTO awaits staging infrastructure.
- **AWS S3 & MinIO Live Object Lock Validation:** RustFS `1.0.7-glibc` validated in CI; AWS S3 and MinIO live verification awaits staging credentials.

## 4. Pending Independent Human Acceptance

- **Independent Review Pack (`G-11`):** Application Security review, DFIR Practitioner method validation, Data Protection Officer (DPO) DPIA (`G-24`), and Investigator UAT ([docs/audits/INDEPENDENT_REVIEW_PACK.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/audits/INDEPENDENT_REVIEW_PACK.md)).
- **Manual WCAG 2.2 AA Accessibility Audit (`G-14`):** Manual screen-reader (NVDA/VoiceOver) and `axe-core` audit.

## 5. Planned

- **Cryptographic Release Signing & Provenance:** Transition `.github/workflows/release.yml` from unsigned artefact preparation to verified cryptographic signing and SLSA provenance attestations prior to Beta/RC publication.
- **Optional BFF Cookie Session Architecture:** Evaluate migrating browser bearer tokens to `HttpOnly` / `Secure` / `SameSite` BFF cookies with CSRF protection prior to General Availability.
- **Dedicated Browser Forensics & Optional Scale Projections:** Extended Chromium/Firefox/Safari SQLite parsers and optional OpenSearch/Neo4j projections after baseline profiling.
