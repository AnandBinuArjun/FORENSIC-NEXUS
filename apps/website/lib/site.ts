export const SITE = {
  name: "ForensicNexus",
  identity: "NEXUS — Evidence Intelligence Studio",
  designSystem: "NEXUS — Evidence Editorial 2.0",
  tagline: "Acquire. Preserve. Analyse. Reconstruct. Prove.",
  philosophy: "Evidence Before Intelligence. Verification Before Conclusion.",
  description:
    "Preserve digital evidence, reconstruct incidents and produce independently verifiable forensic reports in one free, open-source DFIR investigation platform.",
  url: "https://forensicnexus.abarjun.online",
  repoUrl: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS",
  wikiUrl: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/wiki",
  issuesUrl: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/issues",
  securityPolicyUrl: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/SECURITY.md",
  licenseUrl: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/LICENSE",
  author: {
    name: "Anand Binu Arjun",
    role: "Creator & Lead Developer",
    website: "https://abarjun.online",
    email: "anandbinuarjun@zohomail.eu",
    github: "https://github.com/AnandBinuArjun",
  },
  version: "0.1.0-alpha",
  desktopVersion: "0.1.0-1",
  maturityLabel: "v0.1.0-alpha · Pre-Release Alpha (Not Production-Ready)",
  licence: "Apache-2.0",
} as const;

export const PRODUCT_MENU = [
  { href: "/features", title: "Platform Overview", desc: "Evidence-first architecture and verified DFIR capabilities." },
  { href: "/demo", title: "Guided Product Demo", desc: "8-step read-only investigation walkthrough on synthetic lab fixtures." },
  { href: "/desktop", title: "Desktop Application", desc: "Tauri 2 + Rust shell with hash-verified local Python runtime." },
  { href: "/screenshots", title: "Web Application", desc: "NEXUS Evidence Intelligence Studio in genuine product captures." },
  { href: "/enterprise", title: "Enterprise Deployment", desc: "Self-hosted PostgreSQL RLS, OIDC, and S3 Object Lock WORM." },
  { href: "/features/evidence-management", title: "Evidence Management", desc: "Streaming SHA-256 intake, read-only vault, and custody ledger." },
  { href: "/features/investigation-intelligence", title: "Investigation Intelligence", desc: "Chronological timelines, entity graphs, and grounded local AI." },
  { href: "/features/reporting", title: "Signed Reporting", desc: "Five Ed25519-signed export formats with offline CLI verification." },
] as const;

export const SOLUTIONS_MENU = [
  { href: "/#solutions", title: "Digital Forensic Investigators", desc: "Defensible evidence preservation and cryptographic custody trails." },
  { href: "/#solutions", title: "Incident Response Teams", desc: "Rapid triage, timeline correlation, and cross-artefact linking." },
  { href: "/#solutions", title: "SOC Analysts", desc: "Structured escalation from alert triage into preserved case files." },
  { href: "/#solutions", title: "Cybersecurity Researchers", desc: "Reproducible forensic pipelines and auditable local AI evaluation." },
  { href: "/#solutions", title: "Education & Training", desc: "Apache-2.0 synthetic laboratory cases for teaching DFIR methodology." },
] as const;

export const COMPARE_MENU = [
  { href: "/compare", title: "Comparison Centre", desc: "Evidence-backed overview of 20 digital forensics and DFIR tools." },
  { href: "/compare/matrix", title: "Interactive Comparison Matrix", desc: "Compare 2–5 platforms side by side across 12 capability categories." },
  { href: "/compare/open-source", title: "Open-Source Alternatives", desc: "Compare Autopsy, Velociraptor, Volatility 3, Timesketch, and GRR." },
  { href: "/compare/commercial", title: "Commercial Platforms", desc: "Honest trade-offs vs Magnet AXIOM, FTK, EnCase, X-Ways, Cellebrite." },
  { href: "/compare/methodology", title: "Comparison Methodology", desc: "9 capability statuses, 6 validation tiers, and source rules." },
  { href: "/compare/tco", title: "TCO Calculator", desc: "3-year infrastructure vs commercial licence cost planner." },
  { href: "/compare/benchmarks", title: "Benchmark Centre", desc: "Real measured throughput/heap metrics & pending external tests." },
  { href: "/compare/interop", title: "Migration & Interoperability", desc: "Pairing ForensicNexus with Velociraptor, Autopsy, Plaso & KAPE." },
  { href: "/compare/forensicnexus-vs-autopsy", title: "Featured: ForensicNexus vs Autopsy", desc: "Side-by-side Apache-2.0 open-source DFIR comparison." },
] as const;

export const OPEN_SOURCE_MENU = [
  { href: "/contribute", title: "Contribution Centre", desc: "Apache-2.0 pathways, AGENTS.md guardrails, and PR workflow." },
  { href: "/contribute/testing", title: "Alpha Tester Centre", desc: "Structured Windows, Linux, DFIR, and accessibility testing tracks." },
  { href: "/roadmap", title: "Engineering Roadmap", desc: "Open release gates before Beta and production classification." },
  { href: "/trust", title: "Trust Centre", desc: "Live validation register, security controls, and honest limitations." },
  { href: "/security", title: "Security Architecture", desc: "PostgreSQL FORCE RLS, worker sandboxing, and disclosure policy." },
  { href: "/license", title: "Apache-2.0 Licence", desc: "Permissive open-source licensing and third-party notices." },
] as const;

export const RESOURCES_MENU = [
  { href: "/docs", title: "Documentation Centre", desc: "Searchable installation, user, desktop, security, and deployment guides." },
  { href: "/docs/api", title: "OpenAPI Reference", desc: "All 27 FastAPI endpoints generated from contracts/openapi.json." },
  { href: "/learn", title: "Learning Academy", desc: "Structured DFIR pathways and Apache-2.0 synthetic lab exercises." },
  { href: "/help", title: "Help & Troubleshooting", desc: "Verified diagnostics for installers, runtime, SHA-256, and RLS." },
  { href: "/knowledge-base", title: "Knowledge Base & Blog", desc: "Technical articles on custody cryptography, RLS, and AI grounding." },
  { href: "/case-studies", title: "Laboratory Case Studies", desc: "Reproducible synthetic DFIR investigations (Cases 01–05)." },
  { href: "/changelog", title: "Release Changelog", desc: "Verified version history, security fixes, and known limitations." },
  { href: "/faq", title: "FAQ", desc: "Direct answers on licensing, AI boundaries, and downloads." },
] as const;

export const SCREENSHOT_GALLERY = [
  {
    id: "command-centre",
    tab: "Command Centre",
    file: "/screenshots/02-dashboard.png",
    title: "NEXUS Command Centre",
    status: "Implemented & CI-Verified",
    docHref: "/docs",
    caption:
      "Multi-case triage workspace displaying active investigations, custody verification posture, and live runtime health.",
  },
  {
    id: "evidence-vault",
    tab: "Evidence Vault",
    file: "/screenshots/12-custody-ledger.png",
    title: "Evidence Vault & Cryptographic Custody Ledger",
    status: "Implemented & CI-Verified",
    docHref: "/features/evidence-management",
    caption:
      "Append-only custody trail linking every intake, SHA-256 hash verification, examination, and report export with Ed25519 signatures.",
  },
  {
    id: "investigation-canvas",
    tab: "Investigation Canvas",
    file: "/screenshots/03-case-workspace.png",
    title: "Investigation Canvas & Case Workspace",
    status: "Implemented & CI-Verified",
    docHref: "/features",
    caption:
      "Unified case environment combining preserved artefacts, hash provenance, read-only examination jobs, and investigator notes.",
  },
  {
    id: "timeline",
    tab: "Timeline",
    file: "/screenshots/05-investigation-timeline.png",
    title: "Chronological Timeline Reconstruction",
    status: "Implemented & CI-Verified",
    docHref: "/features/investigation-intelligence",
    caption:
      "Correlates host, network, and cloud events chronologically while preserving direct links back to source artefacts.",
  },
  {
    id: "entity-graph",
    tab: "Entity Graph",
    file: "/screenshots/07-entity-graph.png",
    title: "Entity & Relationship Graph",
    status: "Implemented & CI-Verified",
    docHref: "/features/investigation-intelligence",
    caption:
      "Visualises evidence-backed links across processes, accounts, hosts, IP addresses, and preserved files.",
  },
  {
    id: "signed-reports",
    tab: "Signed Reports",
    file: "/screenshots/06-findings-reports.png",
    title: "Findings & Five Signed Report Formats",
    status: "Implemented & CI-Verified",
    docHref: "/features/reporting",
    caption:
      "Generates investigator-approved reports in PDF, DOCX, JSON, HTML, and Markdown bound to Ed25519 signatures.",
  },
] as const;

export const ALL_SCREENSHOTS = [
  ...SCREENSHOT_GALLERY,
  {
    id: "ai-assistant",
    tab: "NEXUS Copilot",
    file: "/screenshots/08-ai-assistant.png",
    title: "Local-First Grounded AI Assistant",
    status: "Lab Smoke-Tested (Local Only)",
    docHref: "/trust",
    caption:
      "Citation-bound local LLM assistant (`CLOUD_AI_ENABLED=false` by default) with abstention guardrails and zero write permissions.",
  },
  {
    id: "forensic-studios",
    tab: "Forensic Studios",
    file: "/screenshots/14-forensic-studios.png",
    title: "Forensic Analysis Studios",
    status: "Implemented",
    docHref: "/features",
    caption: "Dedicated studio views for evidence inspection, adapter execution status, and reproducible method tracking.",
  },
  {
    id: "system-health",
    tab: "System Health",
    file: "/screenshots/15-system-health.png",
    title: "Runtime Security & System Health",
    status: "Implemented & CI-Verified",
    docHref: "/security",
    caption: "Live posture reporting for PostgreSQL RLS, evidence storage, worker isolation, and AI egress boundaries.",
  },
] as const;
