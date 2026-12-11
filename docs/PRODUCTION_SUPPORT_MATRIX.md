# ForensicNexus Production Support Matrix

**Date:** 2026-12-11  
**Current Release Classification:** `v0.1.0-alpha` — **Not Production-Ready**  
**Enforcement Reference:** `services/api/app/config.py`, `services/api/app/routes/analysis.py`, `services/api/app/routes/ai.py`, `infra/docker-compose.prod.yml`

> **Scope Policy:** ForensicNexus does not claim universal production certification across all forensic domains or deployment topologies. Capabilities listed below as *Target Production Scope* remain contingent on completion of the Linux staging drill (`G-15`), full-platform disaster recovery (`G-16`), external forensic reference validation (`G-10`), and independent human sign-off (`G-11`). Unvalidated forensic adapters and AI inference are **enforced disabled by default** when `ENVIRONMENT=production`.

## 1. Platform & Infrastructure Support Matrix

| Layer | Component / Provider | Classification | Validation Basis | Known Limitations |
| :--- | :--- | :--- | :--- | :--- |
| **Host OS** | Ubuntu Server 24.04 LTS (Linux x86_64) | Target Production Scope | GitHub Actions Linux CI (`48831911677`) | Dedicated Linux staging host drill (`G-15`) pending |
| **Host OS** | Windows 10/11 | Laboratory / Development Only | Local dev, pytest (`55` local tests), Edge CDP QA | No native Linux container sandbox or PostgreSQL `FORCE RLS` locally |
| **Container Runtime** | Docker Engine + Docker Compose v2 | Target Production Scope | CI `--network=none --read-only` sandbox & RustFS/PostgreSQL containers | Full multi-service `docker-compose.prod.yml` staging drill pending |
| **Database** | PostgreSQL 16 with `FORCE ROW LEVEL SECURITY` | Target Production Scope | CI Run `48831911677` (`test_postgres_rls.py`, 10 adversarial checks) | Production HA failover & full-platform DR pending |
| **Database** | SQLite (`aiosqlite`) | Laboratory / Development Only | Local pytest (`55 passed`) | **Rejected at startup** when `ENVIRONMENT=production` |
| **Identity Provider** | OIDC / OAuth 2.0 (Keycloak / enterprise IdP via HTTPS JWKS) | Target Production Scope | RS256 JWKS verification + production HTTPS fail-closed config | Live external Keycloak/IdP staging drill pending |
| **Identity Provider** | `dev_local_jwks` | Laboratory / Development Only | Automated local & CI tests | **Rejected at startup** when `ENVIRONMENT=production` |
| **Evidence Vault** | RustFS `1.0.7-glibc` (S3 Object Lock `COMPLIANCE`) | Target Production Scope (CI Validated) | CI Run `48831911677` (`test_minio_object_lock.py`, `403` delete block) | Multi-node HA & backup DR pending |
| **Evidence Vault** | AWS S3 / MinIO (Object Lock `COMPLIANCE`) | Pending Live Validation | S3-compatible boto3 client implemented | Live AWS S3 & MinIO validation pending credentials/staging |
| **Evidence Vault** | `LocalDevVault` (`local_worm`) | Laboratory / Development Only | Local tests & dev workflows | **Rejected at startup** when `ENVIRONMENT=production`; not WORM |
| **TLS Ingress** | Nginx `1.27-alpine` (`infra/nginx/tls.conf`) | Target Production Scope | Config validated statically; read-only container | Live TLS 1.3 + OIDC end-to-end staging drill pending |
| **Browser Engines** | Chromium, Firefox, WebKit, Microsoft Edge | Validated (Automated E2E) | CI Run `48831911677` (3-browser matrix) + local Edge CDP | Manual WCAG 2.2 AA screen-reader audit pending (`G-14`) |
| **Report Formats** | JSON, Markdown, HTML, PDF, DOCX (Ed25519-signed) | Validated (Automated + Offline Verifier) | `tests/test_report_exporters.py`, `tests/test_production_readiness.py`, `tools/verify_report.py` | Independent legal/forensic template review pending (`G-11`) |

## 2. Forensic Engine & Adapter Support Matrix

When `ENVIRONMENT=production`, `services/api/app/routes/analysis.py` enforces `PRODUCTION_VALIDATED_METHODS`. Any adapter outside this set returns `403 Forbidden` (`https://forensicnexus.org/errors/method-disabled-in-production`) unless an operator explicitly sets `ALLOW_UNVALIDATED_METHODS_IN_PRODUCTION=true` after independent validation.

| Method ID | Domain | Engine / Parser | Production Default | Validation Level | Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `file.metadata` | General | Python stdlib + SHA-256 | Enabled (Target Scope) | Unit + Integration + Synthetic Lab | Basic file metadata & entropy only |
| `windows.evtx` | Windows | Python EVTX / XML parser | Enabled (Target Scope) | Synthetic Lab (`Case 01`) | External NIST CFReDS validation pending |
| `windows.artefacts` | Windows | Python structured parser | Enabled (Target Scope) | Synthetic Lab (`Case 01`) | External reference corpus pending |
| `disk.tsk_fls` | Disk | The Sleuth Kit (`fls`) | Enabled (Target Scope) | CI `--network=none` sandbox + Synthetic Lab (`Case 02`) | External Digital Corpora image validation pending |
| `malware.static` | Malware | Python PE/ELF/strings/hashes | Enabled (Target Scope) | Unit + Integration | Static inspection only; no dynamic detonation |
| `malware.yara` | Malware | YARA (`yara` CLI) | Enabled (Target Scope) | CI `--network=none` sandbox (3× repeatability) | Custom rule packs require operator curation |
| `network.pcap_email` | Network / Email | Python PCAP & RFC 5322 parser | Enabled (Target Scope) | Synthetic Lab (`Case 04`) | Large multi-GB captures require streaming tuning |
| `cloud.audit` | Cloud | Python CloudTrail / JSONL parser | Enabled (Target Scope) | Synthetic Lab (`Case 05`) | Schema coverage limited to AWS CloudTrail / JSONL |
| `browser.sqlite` | Browser | Python SQLite read-only parser | Enabled (Target Scope) | Unit + Integration | Encrypted browser profiles require external decryption |
| `mobile_ot.import` | Mobile / OT | Normalised structured import | Enabled (Target Scope) | Unit + Integration | Import-only; does not perform raw mobile extraction |
| `memory.volatility3` | Memory | Volatility 3 (`vol`) | **Disabled by Default (`403`)** | **BLOCKED** (`Case 03`) | Requires `vol` binary, OS symbol tables & authorised RAM image |
| `disk.libewf_info` | Disk (E01) | `ewfinfo` | **Disabled by Default (`403`)** | Unvalidated | Requires live E01 reference corpus validation |
| `timeline.plaso` | Timeline | Plaso (`log2timeline`) | **Disabled by Default (`403`)** | Unvalidated | Requires dedicated Plaso container & benchmark validation |
| `host.dissect` | Endpoint | Fox-IT Dissect | **Disabled by Default (`403`)** | Unvalidated | Requires external reference image validation |
| `network.zeek` | Network | Zeek | **Disabled by Default (`403`)** | Unvalidated | Requires live Zeek sandbox validation |
| `network.tshark` | Network | TShark | **Disabled by Default (`403`)** | Unvalidated | Requires live TShark sandbox validation |
| `malware.capa` | Malware | FLARE CAPA | **Disabled by Default (`403`)** | Unvalidated | Requires CAPA rule bundle & sandbox validation |

## 3. AI Provider Support Matrix

| Provider / Model | Production Default | Validation Status | Enforcement Mechanism |
| :--- | :--- | :--- | :--- |
| **All AI Inference (`POST /ai/query`)** | **Disabled by Default (`403`)** | **FAILED / PARTIAL** (`qwen2.5:3b` failed strict scenario gates in CI Run `48831911928`; 100-scenario multi-model benchmark pending) | `AI_ENABLED_IN_PRODUCTION=false` in `services/api/app/config.py` and `infra/docker-compose.prod.yml` |
| **Local Deterministic Extractive** | Disabled in Production by default; enabled in Dev/Lab | Unit & Integration Tested | Controlled by `AI_ENABLED_IN_PRODUCTION` |
| **Local Ollama (`qwen2.5:3b`, `llama3.2:3b`, `qwen2.5:7b`)** | Disabled in Production by default | Strict 4-scenario gate FAILED on `qwen2.5:3b`; 100-scenario dataset (`datasets/ai_eval/v1.0.0`) pending multi-model hardware run | Controlled by `AI_ENABLED_IN_PRODUCTION` & `OLLAMA_BASE_URL` |
| **External Cloud AI** | **Disabled by Default (`403`)** | Not Validated for Production | `CLOUD_AI_ENABLED=false` + per-case `CaseAIPolicy` dual gate |
