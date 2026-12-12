export interface KbSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  code?: { label: string; content: string };
}

export interface KbArticle {
  slug: string;
  category: string;
  title: string;
  summary: string;
  author: string;
  publishedAt: string;
  lastReviewed: string;
  sourceFile: string;
  sections: KbSection[];
  references: Array<{ label: string; href: string }>;
  relatedSlugs: string[];
}

export const KB_ARTICLES: KbArticle[] = [
  {
    slug: "evidence-integrity-in-forensicnexus",
    category: "Evidence Integrity",
    title: "Evidence Integrity in ForensicNexus",
    summary:
      "How streaming 64 KiB SHA-256 hashing, read-only worker mounts, and S3 Object Lock COMPLIANCE retention protect original digital evidence.",
    author: "Anand Binu Arjun",
    publishedAt: "2026-12-11",
    lastReviewed: "2026-12-12",
    sourceFile: "EVIDENCE_SCHEMA.md",
    sections: [
      {
        id: "streaming-hashing",
        heading: "Streaming SHA-256 Intake",
        paragraphs: [
          "ForensicNexus calculates SHA-256 incrementally in 64 KiB chunks during evidence ingestion rather than buffering full images in memory. The documented streaming benchmark records 1.01 MiB peak Python heap at 318.03 MiB/s on a 1 GiB synthetic input.",
          "All artefact filenames, headers, and archive members are treated as hostile untrusted input. Path traversal ('..'), absolute paths, and symlinks are rejected fail-closed.",
        ],
      },
      {
        id: "storage-profiles",
        heading: "Enterprise Object Lock vs Local Workstation Storage",
        paragraphs: [
          "In self-hosted Enterprise mode, evidence is stored in S3-compatible storage configured with Object Lock COMPLIANCE retention (validated in Linux CI against Apache-2.0 RustFS). Deletion attempts while retention or legal holds are active return HTTP 403.",
          "In Local Workstation mode, the desktop sidecar uses OS read-only file permissions (0444) inside the per-user data directory. This single-user profile must never be represented as equivalent to compliance-mode WORM storage.",
        ],
      },
    ],
    references: [
      { label: "EVIDENCE_SCHEMA.md", href: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/EVIDENCE_SCHEMA.md" },
      { label: "services/api/app/vault.py", href: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/services/api/app/vault.py" },
    ],
    relatedSlugs: ["cryptographic-chain-of-custody", "forensic-adapter-isolation"],
  },
  {
    slug: "cryptographic-chain-of-custody",
    category: "Chain of Custody",
    title: "Designing an Append-Only Ed25519 Custody Ledger",
    summary:
      "How ForensicNexus links every intake, verification, analysis run, and report export into a hash-chained, Ed25519-signed custody trail verifiable offline.",
    author: "Anand Binu Arjun",
    publishedAt: "2026-12-11",
    lastReviewed: "2026-12-12",
    sourceFile: "CHAIN_OF_CUSTODY.md",
    sections: [
      {
        id: "hash-chaining",
        heading: "Sequential Hash Chaining & Signatures",
        paragraphs: [
          "Every custody event serialises canonical JSON containing the actor identity, UTC timestamp, action type, evidence SHA-256 digest, and the hash of the preceding custody event. Each entry is signed with an Ed25519 key so silent modification or removal breaks verification immediately.",
        ],
      },
      {
        id: "offline-verification",
        heading: "Independent Offline Verification",
        paragraphs: [
          "Reviewers can verify exported custody manifests and signed reports without connecting to the ForensicNexus server using the repository CLI verifiers.",
        ],
        code: {
          label: "Verify Report Bundle Offline",
          content: "python tools/verify_report.py --bundle ./report-bundle --public-key ./signing-pub.pem",
        },
      },
    ],
    references: [
      { label: "CHAIN_OF_CUSTODY.md", href: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/CHAIN_OF_CUSTODY.md" },
      { label: "tools/verify_report.py", href: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/tools/verify_report.py" },
    ],
    relatedSlugs: ["evidence-integrity-in-forensicnexus", "verifying-signed-forensic-reports"],
  },
  {
    slug: "postgresql-tenant-isolation-dfir",
    category: "Database Security",
    title: "Multi-Tenant DFIR Isolation with PostgreSQL FORCE RLS",
    summary:
      "Why application-layer WHERE clauses fail under audit—and how PostgreSQL FORCE ROW LEVEL SECURITY plus HTTP 404 masking prevents cross-tenant leakage.",
    author: "Anand Binu Arjun",
    publishedAt: "2026-12-11",
    lastReviewed: "2026-12-12",
    sourceFile: "ARCHITECTURE.md",
    sections: [
      {
        id: "force-rls",
        heading: "Enforcing Isolation Inside the Database Engine",
        paragraphs: [
          "Enterprise migrations in database/migrations/ enable FORCE ROW LEVEL SECURITY on tenant-scoped tables. The runtime role (app_runtime) is never granted BYPASSRLS, ensuring even a bug in an API handler cannot return rows belonging to another tenant.",
        ],
      },
      {
        id: "masking",
        heading: "404 Non-Member Masking",
        paragraphs: [
          "Cross-tenant or unauthorised case probes return HTTP 404 Not Found rather than 403 Forbidden so attackers cannot enumerate valid case identifiers across organisations.",
        ],
      },
    ],
    references: [
      { label: "ARCHITECTURE.md", href: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/ARCHITECTURE.md" },
      { label: "database/migrations/", href: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/tree/main/database/migrations" },
    ],
    relatedSlugs: ["evidence-integrity-in-forensicnexus", "alpha-limitations-and-validation-strategy"],
  },
  {
    slug: "local-ai-grounding-and-abstention",
    category: "AI Governance",
    title: "Citation Grounding & Abstention Guardrails for Local DFIR LLMs",
    summary:
      "Lessons from live Ollama qwen2.5:3b testing: enforcing CLOUD_AI_ENABLED=false, excerpt citations, and mandatory abstention when evidence is absent.",
    author: "Anand Binu Arjun",
    publishedAt: "2026-12-11",
    lastReviewed: "2026-12-12",
    sourceFile: "AI_GOVERNANCE.md",
    sections: [
      {
        id: "boundaries",
        heading: "Strict Read-Only AI Boundaries",
        paragraphs: [
          "External cloud AI is disabled by default (CLOUD_AI_ENABLED=false). AI components have zero write, command-execution, or finding-approval permissions and are disabled in production mode unless explicitly authorised.",
        ],
      },
      {
        id: "abstention-lessons",
        heading: "Remediation from Live Ollama Smoke Testing",
        paragraphs: [
          "In historical CI run 48831911928, qwen2.5:3b emitted a meta-abstention claim object instead of an empty claims array when queried evidence was absent (Q3_abstention_absent). Server-side excerpt-grounding and meta-abstention guardrails were added so absent evidence reliably returns zero unsupported claims.",
          "Current validation scope: the 4-scenario live Ollama smoke test passes in CI, while the full 100-scenario evaluation dataset (60 dev / 40 held-out) remains pending dedicated lab compute (Gate G-10).",
        ],
      },
    ],
    references: [
      { label: "AI_GOVERNANCE.md", href: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/AI_GOVERNANCE.md" },
      { label: "datasets/ai_eval/v1.0.0/scenarios.json", href: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/datasets/ai_eval/v1.0.0/scenarios.json" },
    ],
    relatedSlugs: ["alpha-limitations-and-validation-strategy", "reproducible-forensic-case-studies"],
  },
  {
    slug: "verifying-signed-forensic-reports",
    category: "Reporting",
    title: "Verifying Signed Forensic Reports Offline",
    summary:
      "How ForensicNexus generates PDF, DOCX, JSON, HTML, and Markdown exports bound to Ed25519 signatures and rejects 1-byte tampering.",
    author: "Anand Binu Arjun",
    publishedAt: "2026-12-12",
    lastReviewed: "2026-12-12",
    sourceFile: "tools/verify_report.py",
    sections: [
      {
        id: "formats",
        heading: "Five Signed Formats & Tamper Detection",
        paragraphs: [
          "Report exporters produce JSON, Markdown, HTML, PDF, and DOCX artefacts bound to case evidence SHA-256 digests and Ed25519 signatures. Automated tests under Gate G-22 verify that tools/verify_report.py accepts unmodified bundles and rejects 1-byte tampering, wrong keys, and revoked keys.",
          "Digital signatures prove post-export integrity and provenance. They do not by themselves establish automatic legal admissibility, which depends on jurisdiction and independent review.",
        ],
      },
    ],
    references: [
      { label: "services/api/app/report_exporters.py", href: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/services/api/app/report_exporters.py" },
      { label: "tools/verify_report.py", href: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/tools/verify_report.py" },
    ],
    relatedSlugs: ["cryptographic-chain-of-custody", "release-integrity-sigstore-and-slsa"],
  },
  {
    slug: "forensic-adapter-isolation",
    category: "Security Architecture",
    title: "Forensic Adapter Isolation & Hostile Input Handling",
    summary:
      "Sandboxing external DFIR engines with --network none, read-only evidence mounts, zero shell interpolation, and strict archive validation.",
    author: "Anand Binu Arjun",
    publishedAt: "2026-12-12",
    lastReviewed: "2026-12-12",
    sourceFile: "FORENSIC_METHODOLOGY.md",
    sections: [
      {
        id: "invariants",
        heading: "Mandatory Worker Sandbox Invariants",
        paragraphs: [
          "Forensic parsers routinely process attacker-controlled files. ForensicNexus enforces four baseline controls in every worker adapter:",
        ],
        bullets: [
          "Original evidence is mounted strictly read-only and SHA-256 verified before execution.",
          "Subprocess invocations use argument arrays (shell=False) with allowlisted binaries only.",
          "Worker containers execute with --network none, dropped Linux capabilities, and non-root UID.",
          "Archive extraction rejects '..' path traversal, absolute paths, and symbolic links.",
        ],
      },
    ],
    references: [
      { label: "FORENSIC_METHODOLOGY.md", href: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/FORENSIC_METHODOLOGY.md" },
      { label: "AGENTS.md", href: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/AGENTS.md" },
    ],
    relatedSlugs: ["evidence-integrity-in-forensicnexus", "postgresql-tenant-isolation-dfir"],
  },
  {
    slug: "release-integrity-sigstore-and-slsa",
    category: "Supply-Chain Security",
    title: "Release Integrity with SHA-256, Sigstore Cosign & SLSA Provenance",
    summary:
      "How ForensicNexus verifies published v0.1.0-alpha Windows installers live in CI—including preserving raw CRLF bytes for Cosign verification.",
    author: "Anand Binu Arjun",
    publishedAt: "2026-12-12",
    lastReviewed: "2026-12-12",
    sourceFile: "scripts/website/sync_releases.py",
    sections: [
      {
        id: "supply-chain-layers",
        heading: "Three Distinct Supply-Chain Trust Checks",
        paragraphs: [
          "Website CI executes live cryptographic verification of the published v0.1.0-alpha release on every push using scripts/website/sync_releases.py --verify-binaries --require-sigstore --check-only:",
        ],
        bullets: [
          "Binary SHA-256: downloads both Windows installers (.exe and .msi) and verifies byte-for-byte digests against SHA256SUMS-windows.txt.",
          "Sigstore Cosign: verifies the raw CRLF bytes of SHA256SUMS-windows.txt against SHA256SUMS-windows.txt.sigstore.json and the pinned GitHub Actions OIDC identity.",
          "SLSA Provenance: verifies the attestation bundle via gh attestation verify against AnandBinuArjun/FORENSIC-NEXUS.",
        ],
      },
      {
        id: "os-signing-distinction",
        heading: "Supply-Chain Attestation vs Windows Authenticode",
        paragraphs: [
          "Sigstore and SLSA prove CI build origin, not Windows SmartScreen publisher reputation. Because an Authenticode EV certificate is not yet configured, releases-manifest.json explicitly keeps os_code_signed: false.",
        ],
      },
    ],
    references: [
      { label: "scripts/website/sync_releases.py", href: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/scripts/website/sync_releases.py" },
      { label: "docs/security/GITHUB_ACTIONS_SECURITY.md", href: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/security/GITHUB_ACTIONS_SECURITY.md" },
    ],
    relatedSlugs: ["verifying-signed-forensic-reports", "alpha-limitations-and-validation-strategy"],
  },
  {
    slug: "alpha-limitations-and-validation-strategy",
    category: "Governance",
    title: "Current Alpha Limitations & Evidence-Driven Beta Strategy",
    summary:
      "Why ForensicNexus stays classified as v0.1.0-alpha even when all CI pipelines are green—and the exact external gates required before Beta.",
    author: "Anand Binu Arjun",
    publishedAt: "2026-12-12",
    lastReviewed: "2026-12-12",
    sourceFile: "docs/validation/BETA_READINESS_REPORT.md",
    sections: [
      {
        id: "ci-vs-beta",
        heading: "Passing CI Is Necessary, Not Sufficient",
        paragraphs: [
          "ForensicNexus uses scripts/validation/assess_beta_readiness.py to evaluate readiness strictly from canonical JSON registers. The engine currently reports recommended_maturity_stage: 'Alpha' (beta_eligible: false, stable_eligible: false) because several required external validations remain open.",
        ],
        bullets: [
          "REQ-DSK-01: clean Windows 11 x64 VM acceptance testing without developer tools.",
          "G-09 / REQ-ENT-03: Volatility 3 Case 03 external known-answer memory image validation.",
          "G-10: full 100-scenario live Ollama AI evaluation (beyond the 4-scenario smoke test).",
          "G-14: manual NVDA / VoiceOver screen-reader accessibility audit.",
          "G-11, G-15, G-16, G-23, G-24: independent third-party reviews, Linux staging, full-platform DR, and upgrade/rollback drills.",
        ],
      },
    ],
    references: [
      { label: "docs/validation/BETA_READINESS_REPORT.md", href: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/validation/BETA_READINESS_REPORT.md" },
      { label: "scripts/validation/assess_beta_readiness.py", href: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/scripts/validation/assess_beta_readiness.py" },
    ],
    relatedSlugs: ["local-ai-grounding-and-abstention", "release-integrity-sigstore-and-slsa"],
  },
];

export function estimateReadingMinutes(article: KbArticle): number {
  const words = article.sections
    .flatMap((s) => [s.heading, ...s.paragraphs, ...(s.bullets ?? [])])
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(2, Math.ceil(words / 180));
}

export function getKbArticleBySlug(slug: string): KbArticle | undefined {
  return KB_ARTICLES.find((a) => a.slug === slug);
}

export function getAllKbSlugs(): string[] {
  return KB_ARTICLES.map((a) => a.slug);
}
