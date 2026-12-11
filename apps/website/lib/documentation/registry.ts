import openapiData from "@/content/documentation/openapi-summary.json";
import type { DocArticle, OpenApiSummary } from "./types";

export const OPENAPI_SUMMARY: OpenApiSummary = openapiData as OpenApiSummary;

export const DOC_ARTICLES: DocArticle[] = [
  {
    slug: ["getting-started", "installation"],
    section: "getting-started",
    sectionLabel: "Getting Started",
    title: "Installing ForensicNexus",
    description: "Install the unsigned alpha Windows 11 x64 desktop build or run the self-hosted source stack on Linux and macOS.",
    audience: ["Investigator", "System Administrator", "Developer"],
    editions: ["Windows Desktop (Alpha)", "Linux / macOS Source"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "ALPHA",
    validationStatus: "AUTOMATED_TEST_VALIDATED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: [".github/workflows/desktop-release.yml", "apps/desktop/src-tauri/tauri.conf.json"],
    prerequisites: ["Windows 11 x64 (for NSIS/MSI installer)", "Python 3.12+ and Node.js 22+ (for source evaluation)"],
    blocks: [
      {
        id: "windows-installers",
        heading: "1. Windows 11 x64 Installers (Unsigned Alpha)",
        paragraphs: [
          "Published Windows x64 installers (ForensicNexus_0.1.0-1_x64-setup.exe and ForensicNexus_0.1.0-1_x64_en-US.msi) are distributed exclusively via official GitHub Releases with SHA-256 checksums, a Sigstore Cosign bundle, and a GitHub SLSA Build Provenance attestation.",
        ],
        callout: {
          tone: "warn",
          title: "Unsigned Alpha Disclosure",
          text: "Windows Authenticode OS code signing is not yet configured. Verify SHA-256 checksums and SLSA provenance before launching any downloaded installer.",
        },
      },
      {
        id: "source-setup",
        heading: "2. Linux & macOS Source Evaluation",
        paragraphs: [
          "Native Linux (.deb/.AppImage) and notarised macOS (.dmg) packages are not yet published. Evaluate on Linux or macOS by cloning the Apache-2.0 repository:",
        ],
        code: {
          label: "Clone & Verify Backend Tests",
          content: `git clone https://github.com/AnandBinuArjun/FORENSIC-NEXUS.git
cd FORENSIC-NEXUS
python3 -m pip install -r services/api/requirements.txt
python3 -m pytest -q`,
        },
      },
    ],
    relatedSlugs: ["getting-started/verify-download", "getting-started/first-investigation", "desktop/local-workstation"],
    githubEditPath: "README.md",
  },
  {
    slug: ["getting-started", "verify-download"],
    section: "getting-started",
    sectionLabel: "Getting Started",
    title: "Verifying Downloads, SHA-256 & Provenance",
    description: "Cryptographically verify ForensicNexus release artefacts using PowerShell SHA-256, Cosign, and GitHub CLI SLSA attestations.",
    audience: ["Investigator", "Security Engineer", "System Administrator"],
    editions: ["Windows Desktop (Alpha)", "Release CLI"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "AVAILABLE",
    validationStatus: "AUTOMATED_TEST_VALIDATED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["tools/verify_release.py", "scripts/website/sync_releases.py"],
    prerequisites: ["Downloaded release files + SHA256SUMS-windows.txt", "Optional: GitHub CLI (gh) or Sigstore Cosign"],
    blocks: [
      {
        id: "sha256-check",
        heading: "1. Verify SHA-256 Checksums",
        paragraphs: ["Always compare the calculated file hash against the published SHA256SUMS-windows.txt before running an installer."],
        code: {
          label: "PowerShell SHA-256 Verification",
          content: `Get-FileHash .\\ForensicNexus_0.1.0-1_x64-setup.exe -Algorithm SHA256
Get-FileHash .\\ForensicNexus_0.1.0-1_x64_en-US.msi -Algorithm SHA256
Get-Content .\\SHA256SUMS-windows.txt`,
        },
      },
      {
        id: "slsa-provenance",
        heading: "2. Verify GitHub SLSA Build Provenance",
        paragraphs: ["Confirm the binary was produced by the official GitHub Actions release workflow from AnandBinuArjun/FORENSIC-NEXUS:"],
        code: {
          label: "GitHub CLI Attestation Check",
          content: `gh attestation verify .\\ForensicNexus_0.1.0-1_x64-setup.exe --repo AnandBinuArjun/FORENSIC-NEXUS
gh attestation verify .\\SHA256SUMS-windows.txt --repo AnandBinuArjun/FORENSIC-NEXUS`,
        },
      },
    ],
    relatedSlugs: ["getting-started/installation", "releases/changelog"],
    githubEditPath: "tools/verify_release.py",
  },
  {
    slug: ["getting-started", "first-investigation"],
    section: "getting-started",
    sectionLabel: "Getting Started",
    title: "Your First Investigation Walkthrough",
    description: "End-to-end walkthrough: create a case, preserve evidence with streaming SHA-256, inspect custody, and verify an exported report.",
    audience: ["Investigator", "Student", "Evaluator"],
    editions: ["Web Studio", "Desktop Workstation (Alpha)"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "ALPHA",
    validationStatus: "LAB_VALIDATED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["docs/case-studies/CASE_01_WINDOWS_ENDPOINT_LAB.md", "tools/verify_report.py"],
    prerequisites: ["Running ForensicNexus Web Studio or Local Desktop Workstation", "Authorised synthetic test fixture (never live customer data)"],
    screenshot: {
      src: "/screenshots/03-case-workspace.png",
      alt: "ForensicNexus Case Workspace showing preserved artefacts and SHA-256 hashes",
      caption: "Genuine capture of the NEXUS Investigation Canvas on synthetic Case 01.",
    },
    blocks: [
      {
        id: "step-case",
        heading: "1. Create & Scope the Case",
        paragraphs: [
          "Open Case Explorer, enter a descriptive title and authorisation scope, and select the newly created case. All evidence, timeline events, findings, and custody records are strictly scoped to this case.",
        ],
      },
      {
        id: "step-ingest",
        heading: "2. Acquire & Verify Evidence Read-Only",
        paragraphs: [
          "Import an authorised fixture via Evidence Vault (or the native OS file dialog in Desktop mode). ForensicNexus computes a streaming 64 KiB SHA-256 digest and records the intake event in the append-only Chain of Custody.",
        ],
      },
      {
        id: "step-report",
        heading: "3. Export & Independently Verify the Signed Report",
        paragraphs: ["Generate a signed report (PDF, DOCX, JSON, HTML, or Markdown) and verify its Ed25519 signature offline:"],
        code: {
          label: "Offline Report Verification CLI",
          content: `python tools/verify_report.py --report case-report.json --signature case-report.json.sig --public-key custody-ed25519.pub`,
        },
      },
    ],
    relatedSlugs: ["user-guide/evidence-vault", "user-guide/chain-of-custody", "user-guide/reports"],
    githubEditPath: "docs/case-studies/CASE_01_WINDOWS_ENDPOINT_LAB.md",
  },
  {
    slug: ["user-guide", "case-management"],
    section: "user-guide",
    sectionLabel: "User Guide",
    title: "Case Management & Tenant Isolation",
    description: "Create cases, manage 5-role investigator membership, and enforce PostgreSQL FORCE ROW LEVEL SECURITY with 404 masking.",
    audience: ["Investigator", "SOC Analyst", "Administrator"],
    editions: ["Web Studio", "Self-Hosted Enterprise", "Desktop Workstation (Alpha)"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "AVAILABLE",
    validationStatus: "AUTOMATED_TEST_VALIDATED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["services/api/app/routes/cases.py", "database/migrations/"],
    prerequisites: ["Authenticated investigator session"],
    screenshot: {
      src: "/screenshots/02-dashboard.png",
      alt: "NEXUS Command Centre showing active authorised cases",
      caption: "Multi-case triage overview scoped strictly to verified case memberships.",
    },
    blocks: [
      {
        id: "roles",
        heading: "Role-Based Access Control (5 Roles)",
        paragraphs: ["ForensicNexus enforces five explicit roles across case operations: Owner, Custodian, Examiner, Reviewer, and Auditor. Non-members receive HTTP 404 to prevent case-ID enumeration."],
        bullets: [
          "Enterprise deployments enforce PostgreSQL 16 FORCE ROW LEVEL SECURITY with zero BYPASSRLS privileges for runtime roles.",
          "Local Desktop Workstation uses a single-user SQLite profile without multi-tenant PostgreSQL RLS.",
        ],
      },
    ],
    relatedSlugs: ["user-guide/evidence-vault", "security/architecture"],
    githubEditPath: "services/api/app/routes/cases.py",
  },
  {
    slug: ["user-guide", "evidence-vault"],
    section: "user-guide",
    sectionLabel: "User Guide",
    title: "Evidence Vault, Hashing & Preservation",
    description: "Streaming SHA-256 intake, read-only evidence storage, S3 Object Lock COMPLIANCE mode, and hostile-archive sanitisation.",
    audience: ["Investigator", "System Administrator"],
    editions: ["Web Studio", "Self-Hosted Enterprise", "Desktop Workstation (Alpha)"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "AVAILABLE",
    validationStatus: "AUTOMATED_TEST_VALIDATED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["services/api/app/vault.py", "EVIDENCE_SCHEMA.md"],
    prerequisites: ["Configured S3 Object Lock vault (Enterprise) or LocalDevVault (Lab/Desktop)"],
    blocks: [
      {
        id: "streaming-integrity",
        heading: "Streaming SHA-256 & Hostile File Handling",
        paragraphs: [
          "Uploads are hashed incrementally in 64 KiB chunks (benchmarked at 1.01 MiB peak Python heap on 1 GiB files). All filenames and archive entries are treated as untrusted hostile data: path traversal ('..') and symlinks are rejected fail-closed.",
        ],
      },
      {
        id: "storage-distinction",
        heading: "Enterprise Object Lock vs Local Workstation Storage",
        paragraphs: [
          "Enterprise deployments use S3-compatible Object Lock (COMPLIANCE retention, validated in CI on Apache-2.0 RustFS). Local workstation mode uses OS read-only (0444) permissions and must never be treated as compliance-mode WORM storage.",
        ],
      },
    ],
    relatedSlugs: ["user-guide/chain-of-custody", "deployment/enterprise"],
    githubEditPath: "EVIDENCE_SCHEMA.md",
  },
  {
    slug: ["user-guide", "chain-of-custody"],
    section: "user-guide",
    sectionLabel: "User Guide",
    title: "Cryptographic Chain of Custody",
    description: "Append-only custody event ledger with previous-hash linkage, Ed25519 signatures, and tamper detection.",
    audience: ["Investigator", "Auditor", "Forensic Reviewer"],
    editions: ["Web Studio", "Self-Hosted Enterprise", "Desktop Workstation (Alpha)"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "AVAILABLE",
    validationStatus: "AUTOMATED_TEST_VALIDATED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["CHAIN_OF_CUSTODY.md", "services/api/app/custody.py"],
    prerequisites: ["Configured Ed25519 custody signing key"],
    screenshot: {
      src: "/screenshots/12-custody-ledger.png",
      alt: "Cryptographic Chain of Custody Ledger",
      caption: "Append-only custody audit trail recording actor, UTC timestamp, action, and Ed25519 signature.",
    },
    blocks: [
      {
        id: "custody-chain",
        heading: "Sequential Hash-Chained Events",
        paragraphs: [
          "Every acquisition, hash verification, analysis run, and report export appends a canonical JSON record chained to the previous event hash and signed with Ed25519. Silent deletion or mutation breaks chain verification immediately.",
        ],
      },
    ],
    relatedSlugs: ["user-guide/evidence-vault", "user-guide/reports"],
    githubEditPath: "CHAIN_OF_CUSTODY.md",
  },
  {
    slug: ["user-guide", "reports"],
    section: "user-guide",
    sectionLabel: "User Guide",
    title: "Signed Forensic Reporting & Offline Verification",
    description: "Export investigator-reviewed reports in PDF, DOCX, JSON, HTML, and Markdown and verify Ed25519 signatures offline.",
    audience: ["Investigator", "Reviewer", "Legal / DPO"],
    editions: ["Web Studio", "Self-Hosted Enterprise", "Desktop Workstation (Alpha)"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "AVAILABLE",
    validationStatus: "AUTOMATED_TEST_VALIDATED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["tools/verify_report.py", "services/api/app/report_exporters.py"],
    prerequisites: ["Reviewed case findings"],
    screenshot: {
      src: "/screenshots/06-findings-reports.png",
      alt: "Findings and Signed Report Exports",
      caption: "Five signed report export formats bound to SHA-256 evidence digests.",
    },
    blocks: [
      {
        id: "formats",
        heading: "Supported Export Formats & Offline Verifier",
        paragraphs: [
          "Reports export in PDF, DOCX, JSON, HTML, and Markdown. Offline verification via tools/verify_report.py detects 1-byte tampering, wrong signing keys, and revoked keys without requiring server access.",
        ],
        callout: {
          tone: "info",
          title: "Legal Admissibility Note",
          text: "Cryptographic signatures prove post-export document integrity, not automatic legal admissibility or forensic laboratory accreditation.",
        },
      },
    ],
    relatedSlugs: ["user-guide/chain-of-custody", "getting-started/first-investigation"],
    githubEditPath: "tools/verify_report.py",
  },
  {
    slug: ["desktop", "local-workstation"],
    section: "desktop",
    sectionLabel: "Desktop Application",
    title: "ForensicNexus Desktop & Rust IPC Architecture",
    description: "How Tauri 2, Rust RuntimeManager, bundled PyInstaller sidecar verification, and the hardened API proxy work.",
    audience: ["Investigator", "Security Engineer", "Developer"],
    editions: ["Windows Desktop (Alpha)"],
    productVersion: "v0.1.0-alpha (Desktop 0.1.0-1)",
    featureStatus: "ALPHA",
    validationStatus: "AUTOMATED_TEST_VALIDATED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["apps/desktop/src-tauri/src/runtime.rs", "apps/desktop/src-tauri/src/commands.rs"],
    prerequisites: ["Windows 11 x64 with WebView2 runtime"],
    blocks: [
      {
        id: "ipc-security",
        heading: "Hardened Rust IPC Proxy & Loopback Isolation",
        paragraphs: [
          "The Tauri 2 shell enforces withGlobalTauri: false, verifies every bundled Python sidecar file against backend-manifest.json before launch, binds FastAPI strictly to 127.0.0.1, and keeps the per-launch 256-bit X-Desktop-IPC-Token inside Rust memory—never exposed to WebView JavaScript.",
        ],
        bullets: [
          "No HTTP redirects (reqwest::redirect::Policy::none()), 64 KiB request cap, 2 MiB response cap.",
          "Strict allowlist of /api/v1/ endpoints with encoded traversal (%2e, %2f, %5c) rejection.",
          "Native OS file dialog (select_and_hash_evidence) prevents arbitrary filesystem path reads over IPC.",
        ],
      },
    ],
    relatedSlugs: ["getting-started/installation", "security/architecture"],
    githubEditPath: "apps/desktop/src-tauri/src/runtime.rs",
  },
  {
    slug: ["ai", "local-models"],
    section: "ai",
    sectionLabel: "AI & Nexus Copilot",
    title: "Local-First AI, Ollama & Citation Guardrails",
    description: "Configure local Ollama models with CLOUD_AI_ENABLED=false, mandatory artefact citations, and abstention guardrails.",
    audience: ["Investigator", "AI Engineer", "Security Architect"],
    editions: ["Web Studio", "Self-Hosted Enterprise"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "EXPERIMENTAL",
    validationStatus: "LAB_VALIDATED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["AI_GOVERNANCE.md", "services/api/app/routes/ai.py", "tools/eval_live_ollama.py"],
    prerequisites: ["Self-hosted Ollama running locally (e.g. qwen2.5:3b)"],
    screenshot: {
      src: "/screenshots/08-ai-assistant.png",
      alt: "Nexus Copilot local-first grounded AI interface",
      caption: "Citation-bound local AI assistant with zero write or approval permissions.",
    },
    blocks: [
      {
        id: "boundaries",
        heading: "Strict Non-Autonomous Boundaries",
        paragraphs: [
          "External cloud AI is disabled by default (CLOUD_AI_ENABLED=false) and AI_ENABLED_IN_PRODUCTION=false fails closed with HTTP 403 in production profiles. AI has zero permissions to modify evidence, execute commands, alter legal holds, or approve findings.",
        ],
        callout: {
          tone: "warn",
          title: "Current AI Evaluation Scope",
          text: "4-scenario live Ollama (qwen2.5:3b) smoke testing passed in CI. Full 100-scenario held-out evaluation (datasets/ai_eval/v1.0.0/scenarios.json) remains pending dedicated GPU/CPU runner allocation.",
        },
      },
    ],
    relatedSlugs: ["security/architecture", "developers/architecture"],
    githubEditPath: "AI_GOVERNANCE.md",
  },
  {
    slug: ["deployment", "enterprise"],
    section: "deployment",
    sectionLabel: "Deployment & Admin",
    title: "Self-Hosted Enterprise Deployment (Linux)",
    description: "Deploy PostgreSQL 16 FORCE RLS, S3 Object Lock, OIDC, reverse proxy TLS, and network-isolated forensic workers.",
    audience: ["System Administrator", "DevSecOps Engineer"],
    editions: ["Self-Hosted Enterprise"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "ALPHA",
    validationStatus: "AUTOMATED_TEST_VALIDATED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["DEPLOYMENT.md", "infra/docker-compose.prod.yml", "docs/operations/UPGRADE_AND_ROLLBACK.md"],
    prerequisites: ["Hardened Linux x64 host (Ubuntu 24.04 LTS / Debian 12)", "PostgreSQL 16+", "S3-compatible Object Lock storage", "OIDC Identity Provider + TLS 1.2+/1.3"],
    blocks: [
      {
        id: "fail-closed",
        heading: "Fail-Closed Production Startup Validation",
        paragraphs: [
          "In production mode, Settings.validate_production_security() refuses startup if SQLite, dev_local_jwks, plain HTTP OIDC issuers, local_worm storage, default KMS identifiers, or wildcard CORS origins are configured.",
        ],
        callout: {
          tone: "warn",
          title: "Staging & DR Gate Notice",
          text: "PostgreSQL RLS and RustFS Object Lock pass Linux CI, but full-platform Linux staging (G-15) and full-platform disaster recovery (G-16) remain open release gates.",
        },
      },
    ],
    relatedSlugs: ["security/architecture", "user-guide/evidence-vault"],
    githubEditPath: "DEPLOYMENT.md",
  },
  {
    slug: ["security", "architecture"],
    section: "security",
    sectionLabel: "Security & Trust",
    title: "Security Architecture & Trust Boundaries",
    description: "Hostile-data handling, worker sandboxing (--network=none), PyJWT verification, PostgreSQL RLS, and supply-chain security.",
    audience: ["Security Architect", "Penetration Tester", "Auditor"],
    editions: ["Web Studio", "Desktop Workstation (Alpha)", "Self-Hosted Enterprise"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "AVAILABLE",
    validationStatus: "AUTOMATED_TEST_VALIDATED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["SECURITY.md", "docs/THREAT_MODEL.md", ".github/workflows/security.yml"],
    prerequisites: [],
    blocks: [
      {
        id: "core-controls",
        heading: "Verified Security Controls",
        paragraphs: ["ForensicNexus enforces defence-in-depth across every processing boundary:"],
        bullets: [
          "Zero shell=True interpolation; argument arrays only (subprocess.run([...], shell=False)).",
          "Forensic workers run unprivileged with --network=none and read-only evidence mounts.",
          "Strict PyJWT==2.15.1 verification (replacing vulnerable python-jose) with algorithm-confusion tests.",
          "SHA-pinned GitHub Actions, CodeQL, Bandit, Gitleaks, pip-audit, npm audit, Trivy, CycloneDX SBOMs, and Sigstore Cosign.",
        ],
      },
    ],
    relatedSlugs: ["deployment/enterprise", "desktop/local-workstation"],
    githubEditPath: "SECURITY.md",
  },
  {
    slug: ["developers", "architecture"],
    section: "developers",
    sectionLabel: "Developer Portal",
    title: "Repository Structure & Developer Setup",
    description: "Navigate the ForensicNexus monorepo (apps/web, apps/desktop, apps/website, services/api, services/worker) and run local tests.",
    audience: ["Software Developer", "Contributor"],
    editions: ["Web Studio", "Desktop", "Website", "Backend API"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "AVAILABLE",
    validationStatus: "AUTOMATED_TEST_VALIDATED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["AGENTS.md", "ARCHITECTURE.md", "pytest.ini"],
    prerequisites: ["Git", "Python 3.12+", "Node.js 22+", "Optional: Rust stable for Tauri desktop builds"],
    blocks: [
      {
        id: "monorepo-map",
        heading: "Monorepo Layout",
        paragraphs: ["All application editions share one canonical repository while preserving strict separation between public marketing pages and authenticated investigation workspaces:"],
        bullets: [
          "apps/website/ — Public NEXUS Evidence Editorial website, Download Centre, Comparison Centre & Docs.",
          "apps/web/ — Authenticated NEXUS Evidence Intelligence Studio (Next.js 16).",
          "apps/desktop/ — Tauri 2 + Rust native workstation & Vite TypeScript UI.",
          "services/api/ & services/worker/ — FastAPI backend and isolated forensic worker adapters.",
          "contracts/openapi.json — Canonical OpenAPI 3.1 API contract.",
        ],
      },
      {
        id: "run-tests",
        heading: "Running the Automated Test Suite",
        paragraphs: ["Run backend, security, release, desktop, and comparison verification tests locally:"],
        code: {
          label: "Local Verification Commands",
          content: `python -m pytest -q
python tools/verify_readiness.py
python scripts/website/validate_release_manifest.py
python scripts/website/validate_comparison_data.py`,
        },
      },
    ],
    relatedSlugs: ["contributing/getting-started", "security/architecture"],
    githubEditPath: "ARCHITECTURE.md",
  },
  {
    slug: ["contributing", "getting-started"],
    section: "contributing",
    sectionLabel: "Contribution Centre",
    title: "Contributing to ForensicNexus",
    description: "Open-source contribution workflow, coding standards, forensic research submissions, and private security disclosure rules.",
    audience: ["Contributor", "Forensic Researcher", "Security Researcher"],
    editions: ["All Editions"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "AVAILABLE",
    validationStatus: "SOURCE_INSPECTED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["CONTRIBUTING.md", "AGENTS.md", "CODE_OF_CONDUCT.md", "SECURITY.md"],
    prerequisites: ["Read AGENTS.md and CONTRIBUTING.md"],
    blocks: [
      {
        id: "contrib-rules",
        heading: "Non-Negotiable Contribution Rules",
        paragraphs: ["Every pull request must uphold ForensicNexus's evidence-integrity standards:"],
        bullets: [
          "Never commit secrets, API keys, private signing keys, or live customer/employee forensic evidence.",
          "Never fabricate test outcomes, screenshots, benchmarks, or forensic findings.",
          "Include automated unit and negative regression tests for all security-sensitive or parser changes.",
          "Report security vulnerabilities privately via GitHub Security Advisories or anandbinuarjun@zohomail.eu (never in public issues).",
        ],
      },
      {
        id: "forensic-research",
        heading: "Forensic Dataset & Parser Contributions",
        paragraphs: [
          "Forensic researchers contributing known-answer datasets or adapter validations must document dataset source, licence, SHA-256 hash, engine version, exact reproduction commands, and known false-positive/false-negative limitations.",
        ],
      },
    ],
    relatedSlugs: ["developers/architecture", "security/architecture"],
    githubEditPath: "CONTRIBUTING.md",
  },
  {
    slug: ["releases", "changelog"],
    section: "releases",
    sectionLabel: "Releases",
    title: "Release Notes, Versioning & Support Policy",
    description: "Published v0.1.0-alpha release history, version binding across Web/Desktop/API, and pre-release support policy.",
    audience: ["All Users"],
    editions: ["All Editions"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "ALPHA",
    validationStatus: "AUTOMATED_TEST_VALIDATED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["CHANGELOG.md", "version.json", "apps/website/content/releases-manifest.json"],
    prerequisites: [],
    blocks: [
      {
        id: "v010-alpha",
        heading: "v0.1.0-alpha (Published 2026-12-11 — Pre-Release Alpha)",
        paragraphs: [
          "First public pre-release alpha including Windows 11 x64 NSIS (.exe) and WiX (.msi) unsigned alpha installers (desktop WiX numeric pre-release 0.1.0-1), SHA256SUMS-windows.txt, Sigstore Cosign signature bundle, and GitHub SLSA Build Provenance attestation.",
        ],
        bullets: [
          "Authoritative version manifest tracked in version.json.",
          "Support policy: Community open-source maintenance via GitHub Issues & Discussions; no commercial SLAs.",
        ],
      },
    ],
    relatedSlugs: ["getting-started/installation", "getting-started/verify-download"],
    githubEditPath: "CHANGELOG.md",
  },
  {
    slug: ["glossary"],
    section: "reference",
    sectionLabel: "Technical Reference",
    title: "DFIR & ForensicNexus Technical Glossary",
    description: "Clear definitions of core digital forensics, cryptography, security, and supply-chain terms used across ForensicNexus.",
    audience: ["Student", "Investigator", "All Users"],
    editions: ["All Editions"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "AVAILABLE",
    validationStatus: "SOURCE_INSPECTED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["FORENSIC_METHODOLOGY.md", "CHAIN_OF_CUSTODY.md"],
    prerequisites: [],
    blocks: [
      {
        id: "terms",
        heading: "Core Terms",
        paragraphs: ["Key technical definitions referenced across ForensicNexus documentation:"],
        bullets: [
          "Chain of Custody — Chronological, tamper-evident record of every acquisition, transfer, analysis, and export of an evidence item.",
          "SHA-256 — 256-bit cryptographic hash function used to verify evidence byte integrity before and after analysis.",
          "Ed25519 — Modern elliptic-curve digital signature scheme used by ForensicNexus to sign custody entries and exported reports.",
          "WORM / S3 Object Lock — Write-Once-Read-Many storage enforcing retention locks and legal holds against premature deletion.",
          "PostgreSQL FORCE ROW LEVEL SECURITY (RLS) — Database-layer policy enforcing tenant isolation even for table owners.",
          "SBOM (CycloneDX) — Machine-readable Software Bill of Materials listing application and container dependencies.",
          "Sigstore Cosign & SLSA Provenance — Keyless cryptographic signing and verifiable build-origin attestations for software releases.",
          "Local-First AI & Evidence Grounding — On-premise LLM inference (CLOUD_AI_ENABLED=false) restricted to citing verified case artefacts and abstaining when evidence is absent.",
          "Known-Answer Testing — Validating forensic parsers against reference datasets with independently established ground truth.",
          "RPO / RTO — Recovery Point Objective (maximum tolerable data loss) and Recovery Time Objective (maximum tolerable downtime) during disaster recovery.",
        ],
      },
    ],
    relatedSlugs: ["getting-started/first-investigation", "security/architecture"],
    githubEditPath: "FORENSIC_METHODOLOGY.md",
  },
  {
    slug: ["contributing", "development-setup"],
    section: "contributing",
    sectionLabel: "Contributing",
    title: "Local Development Environment Setup",
    description: "Configure Python 3.12, Node.js 22, Rust/Tauri, and automated verification tools for local ForensicNexus development.",
    audience: ["Contributor", "Developer"],
    editions: ["Source Repository"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "AVAILABLE",
    validationStatus: "AUTOMATED_TEST_VALIDATED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["CONTRIBUTING.md", "AGENTS.md", "services/api/requirements.txt"],
    prerequisites: ["Git", "Python 3.12+", "Node.js 22+ & npm", "Optional: Rust stable + Tauri 2 CLI for desktop builds"],
    blocks: [
      {
        id: "backend-and-tests",
        heading: "1. Backend & Repository Test Suite",
        paragraphs: ["Install API dependencies and execute the full pytest and static readiness checks before making changes:"],
        code: {
          label: "Python Setup & Verification",
          content: `python -m pip install -r services/api/requirements.txt
python -m pytest -q
python tools/verify_readiness.py
python scripts/documentation/validate_website_docs.py`,
        },
      },
      {
        id: "website-and-web",
        heading: "2. Official Website & Web Studio",
        paragraphs: ["Both apps/website and apps/web use locked npm dependencies and strict TypeScript checking:"],
        code: {
          label: "Website Typecheck, Build & Security Audit",
          content: `cd apps/website
npm ci
npm run typecheck
npm run build
npm audit --audit-level=high`,
        },
      },
    ],
    relatedSlugs: ["contributing/getting-started", "developers/backend", "developers/desktop"],
    githubEditPath: "CONTRIBUTING.md",
  },
  {
    slug: ["contributing", "forensic-research"],
    section: "contributing",
    sectionLabel: "Contributing",
    title: "Forensic Research & Dataset Validation Guide",
    description: "Submit reproducible known-answer forensic validations with authorised datasets, SHA-256 provenance, and explicit limitations.",
    audience: ["Forensic Researcher", "Investigator", "Contributor"],
    editions: ["Forensic Validation"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "AVAILABLE",
    validationStatus: "SOURCE_INSPECTED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["FORENSIC_METHODOLOGY.md", "docs/METHOD_REGISTER.md", "docs/validation/validation-register.json"],
    prerequisites: ["Authorised synthetic or public licensed forensic dataset"],
    blocks: [
      {
        id: "dataset-requirements",
        heading: "Mandatory Dataset & Provenance Requirements",
        paragraphs: ["Every forensic validation contribution must be independently reproducible without exposing sensitive personal or customer data."],
        bullets: [
          "Authorised dataset name, licence, and source URL (never real case or employee data).",
          "Exact SHA-256 checksum of the input image or fixture.",
          "Exact ForensicNexus commit SHA and external engine version (e.g. Sleuth Kit, Volatility 3, Plaso).",
          "Documented ground truth, actual observed outputs, and explicit known limitations.",
        ],
      },
    ],
    relatedSlugs: ["contributing/getting-started", "developers/forensic-workers"],
    githubEditPath: "FORENSIC_METHODOLOGY.md",
  },
  {
    slug: ["contributing", "security"],
    section: "contributing",
    sectionLabel: "Contributing",
    title: "Security Research & Responsible Disclosure",
    description: "Report vulnerabilities privately, test RLS and worker isolation safely, and understand mandatory human review gates.",
    audience: ["Security Researcher", "Contributor"],
    editions: ["All Editions"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "AVAILABLE",
    validationStatus: "SOURCE_INSPECTED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["SECURITY.md", "AGENTS.md"],
    prerequisites: ["Read SECURITY.md before testing or reporting"],
    blocks: [
      {
        id: "private-reporting",
        heading: "Coordinated Private Disclosure",
        paragraphs: [
          "Never open public GitHub issues for unpatched security vulnerabilities. Email anandbinuarjun@zohomail.eu with reproduction steps, affected commit SHA, and impact assessment.",
        ],
        callout: {
          tone: "warn",
          title: "Mandatory Human Review Gates",
          text: "Any pull request modifying custody cryptography, PostgreSQL RLS policies, authentication/authorisation, evidence deletion, or external AI egress requires explicit human maintainer review.",
        },
      },
    ],
    relatedSlugs: ["security/architecture", "contributing/getting-started"],
    githubEditPath: "SECURITY.md",
  },
  {
    slug: ["developers", "backend"],
    section: "developers",
    sectionLabel: "Developers",
    title: "FastAPI Backend & Database Architecture",
    description: "Explore services/api routers, streaming vault storage, Ed25519 custody ledger, report exporters, and PostgreSQL FORCE RLS migrations.",
    audience: ["Developer", "Backend Engineer"],
    editions: ["Enterprise", "Local Workstation"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "AVAILABLE",
    validationStatus: "AUTOMATED_TEST_VALIDATED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["services/api/app/vault.py", "services/api/app/custody.py", "services/api/app/report_exporters.py", "contracts/openapi.json"],
    prerequisites: ["Python 3.12+", "FastAPI and PostgreSQL familiarity"],
    blocks: [
      {
        id: "modules",
        heading: "Core Backend Modules",
        paragraphs: ["The FastAPI service exposes 27 endpoints documented in contracts/openapi.json and verified by automated tests."],
        bullets: [
          "services/api/app/vault.py — Streaming 64 KiB SHA-256 evidence intake and S3 Object Lock / local read-only storage.",
          "services/api/app/custody.py — Append-only hash-chained custody events signed with Ed25519.",
          "services/api/app/report_exporters.py — Signed PDF, DOCX, JSON, HTML, and Markdown report generation.",
          "database/migrations/ — PostgreSQL migrations enforcing FORCE ROW LEVEL SECURITY on tenant tables.",
        ],
      },
    ],
    relatedSlugs: ["developers/architecture", "developers/desktop", "developers/forensic-workers"],
    githubEditPath: "ARCHITECTURE.md",
  },
  {
    slug: ["developers", "desktop"],
    section: "developers",
    sectionLabel: "Developers",
    title: "Tauri 2 & Rust Desktop Runtime Architecture",
    description: "Inspect apps/desktop IPC security boundaries, Rust-held per-launch bearer tokens, manifest integrity verification, and PyInstaller sidecar bundling.",
    audience: ["Developer", "Rust Engineer", "Desktop Engineer"],
    editions: ["Windows Desktop (Alpha)"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "ALPHA",
    validationStatus: "AUTOMATED_TEST_VALIDATED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["apps/desktop/src-tauri/src/runtime.rs", "apps/desktop/src-tauri/src/commands.rs", "apps/desktop/src/main.ts"],
    prerequisites: ["Rust stable toolchain", "Node.js 22+", "Python 3.12+ (PyInstaller)"],
    blocks: [
      {
        id: "rust-ipc-proxy",
        heading: "Rust-Mediated IPC & Fail-Closed Sidecar Verification",
        paragraphs: [
          "The desktop webview never receives raw loopback bearer tokens or unrestricted filesystem access. All backend API calls traverse the Rust desktop_api_request IPC proxy with strict /api/v1/ path allowlisting, redirect blocking (Policy::none()), and 64 KiB request / 2 MiB response caps.",
        ],
        bullets: [
          "RuntimeManager verifies every file SHA-256 in backend-manifest.json before spawning the sidecar.",
          "withGlobalTauri is disabled; typed @tauri-apps/api/core invoke calls are used exclusively.",
          "Zero innerHTML or raw HTML string interpolation in apps/desktop/src/main.ts.",
        ],
      },
    ],
    relatedSlugs: ["desktop/local-workstation", "developers/backend"],
    githubEditPath: "apps/desktop/src-tauri/src/runtime.rs",
  },
  {
    slug: ["developers", "forensic-workers"],
    section: "developers",
    sectionLabel: "Developers",
    title: "Isolated Forensic Worker & Adapter Development",
    description: "Build safe forensic analysis adapters under services/worker with --network none, read-only evidence mounts, and zero shell interpolation.",
    audience: ["Developer", "Forensic Engineer"],
    editions: ["Enterprise", "Managed Lab"],
    productVersion: "v0.1.0-alpha",
    featureStatus: "EXPERIMENTAL",
    validationStatus: "AUTOMATED_TEST_VALIDATED",
    documentationStatus: "PUBLISHED",
    lastReviewed: "2026-12-11",
    sourceFiles: ["FORENSIC_METHODOLOGY.md", "AGENTS.md"],
    prerequisites: ["Docker / Linux container security knowledge", "Python 3.12+"],
    blocks: [
      {
        id: "worker-isolation",
        heading: "Mandatory Worker Sandbox Invariants",
        paragraphs: ["Forensic parsers treat all evidence bytes, filenames, and archives as hostile untrusted input."],
        bullets: [
          "Original evidence is mounted strictly read-only; SHA-256 is verified prior to parsing.",
          "Subprocesses must use argument arrays (subprocess.run([...], shell=False)) with allowlisted binaries only.",
          "Archive extraction rejects '..' path traversal, absolute paths, and symlinks.",
          "Worker containers execute with --network none, dropped Linux capabilities, and non-root UID.",
        ],
      },
    ],
    relatedSlugs: ["developers/backend", "contributing/forensic-research"],
    githubEditPath: "FORENSIC_METHODOLOGY.md",
  },
];

export function getPublishedDocs(): DocArticle[] {
  return DOC_ARTICLES.filter((d) => d.documentationStatus === "PUBLISHED");
}

export function getDocBySlug(slug: string[]): DocArticle | undefined {
  const joined = slug.join("/");
  return getPublishedDocs().find((d) => d.slug.join("/") === joined);
}

export function getAllDocSlugs(): string[][] {
  return getPublishedDocs().map((d) => d.slug);
}

export function getDocSections(): Array<{ key: string; label: string; articles: DocArticle[] }> {
  const map = new Map<string, { key: string; label: string; articles: DocArticle[] }>();
  for (const doc of getPublishedDocs()) {
    if (!map.has(doc.section)) {
      map.set(doc.section, { key: doc.section, label: doc.sectionLabel, articles: [] });
    }
    map.get(doc.section)!.articles.push(doc);
  }
  return Array.from(map.values());
}
