export const SITE = {
  name: "ForensicNexus",
  identity: "NEXUS — Evidence Intelligence Studio",
  tagline: "Acquire. Preserve. Analyse. Reconstruct. Prove.",
  philosophy: "Evidence Before Intelligence. Verification Before Conclusion.",
  description:
    "Open-source, evidence-first Digital Forensics & Incident Response (DFIR) platform with cryptographic chain of custody, forensic investigation workflows, immutable evidence preservation, and local-first AI assistance.",
  url: "https://forensicnexus.abarjun.online",
  repoUrl: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS",
  wikiUrl: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/wiki",
  issuesUrl: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/issues",
  securityPolicyUrl: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/SECURITY.md",
  licenseUrl: "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/LICENSE",
  author: {
    name: "Anand Binu Arjun",
    website: "https://abarjun.online",
    email: "anandbinuarjun@zohomail.eu",
    github: "https://github.com/AnandBinuArjun",
  },
  version: "0.1.0-alpha.1",
  maturityLabel: "v0.1.0-alpha · Pre-Release Alpha (Not Production-Ready)",
  licence: "Apache-2.0",
} as const;

export const NAV_LINKS = [
  { href: "/features", label: "Features" },
  { href: "/desktop", label: "Desktop" },
  { href: "/enterprise", label: "Enterprise" },
  { href: "/security", label: "Security" },
  { href: "/trust", label: "Trust & Evidence" },
  { href: "/screenshots", label: "Screenshots" },
  { href: "/knowledge-base", label: "Docs" },
  { href: "/download", label: "Download" },
] as const;

export const SCREENSHOT_GALLERY = [
  {
    file: "/screenshots/02-dashboard.png",
    title: "NEXUS Command Centre",
    caption: "Multi-case triage overview with active investigation counts, custody verification posture, and runtime readiness indicators.",
  },
  {
    file: "/screenshots/03-case-workspace.png",
    title: "Investigation Canvas & Evidence Vault",
    caption: "Case workspace displaying preserved artefacts, immutable SHA-256 hashes, and read-only forensic examination controls.",
  },
  {
    file: "/screenshots/05-investigation-timeline.png",
    title: "Forensic Timeline Reconstruction",
    caption: "Chronological event correlation across ingested host, network, and cloud artefacts with source provenance.",
  },
  {
    file: "/screenshots/07-entity-graph.png",
    title: "Entity & Relationship Graph",
    caption: "Interactive graph connecting processes, accounts, hosts, IP addresses, and linked evidence artefacts.",
  },
  {
    file: "/screenshots/12-custody-ledger.png",
    title: "Cryptographic Chain-of-Custody Ledger",
    caption: "Append-only custody audit trail recording acquisition, verification, analysis, and export events with Ed25519 signatures.",
  },
  {
    file: "/screenshots/06-findings-reports.png",
    title: "Findings & Signed Report Exports",
    caption: "Investigator-reviewed findings and five signed export formats (JSON, HTML, Markdown, CSV, PDF).",
  },
  {
    file: "/screenshots/08-ai-assistant.png",
    title: "Local-First Grounded AI Assistant",
    caption: "Citation-bound local LLM assistant (`CLOUD_AI_ENABLED=false` by default) with abstention guardrails and zero write authority.",
  },
  {
    file: "/screenshots/14-forensic-studios.png",
    title: "Forensic Analysis Studios",
    caption: "Dedicated studio views for evidence inspection, adapter execution status, and reproducible method tracking.",
  },
  {
    file: "/screenshots/15-system-health.png",
    title: "Runtime Security & System Health",
    caption: "Live posture reporting for PostgreSQL RLS, evidence vault storage, worker isolation, and AI egress boundaries.",
  },
] as const;
