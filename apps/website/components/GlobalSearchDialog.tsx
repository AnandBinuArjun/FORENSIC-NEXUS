"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import products from "@/content/comparisons/products.json";
import validation from "@/content/validation-snapshot.json";
import { getPublishedDocs, OPENAPI_SUMMARY } from "@/lib/documentation/registry";
import { KB_ARTICLES } from "@/lib/knowledge-base/articles";

interface SearchResult {
  title: string;
  href: string;
  category: string;
  desc: string;
}

const STATIC_PAGES: SearchResult[] = [
  { title: "Guided Product Demo (8-Step Walkthrough)", href: "/demo", category: "Product", desc: "Read-only investigation demo on synthetic lab fixtures." },
  { title: "Platform Features", href: "/features", category: "Product", desc: "Evidence-first architecture and verified DFIR capabilities." },
  { title: "Desktop Application", href: "/desktop", category: "Product", desc: "Tauri 2 shell with hash-verified local Python runtime." },
  { title: "Enterprise Deployment", href: "/enterprise", category: "Product", desc: "Self-hosted PostgreSQL RLS, OIDC and S3 Object Lock." },
  { title: "Product Screenshots", href: "/screenshots", category: "Product", desc: "Genuine NEXUS Studio captures." },
  { title: "Download ForensicNexus & Verify", href: "/download", category: "Download", desc: "Windows x64 alpha installers with SHA-256, Sigstore & SLSA verification." },
  { title: "Local Browser Checksum Verifier", href: "/download/verify", category: "Download", desc: "Hash a downloaded installer locally; nothing is uploaded." },
  { title: "Trust Centre", href: "/trust", category: "Trust", desc: "Generated validation snapshot, gates and open blockers." },
  { title: "Security Architecture", href: "/security", category: "Trust", desc: "PostgreSQL FORCE RLS, worker isolation and disclosure policy." },
  { title: "Comparison Centre", href: "/compare", category: "Compare", desc: "Evidence-backed comparison of 20 DFIR tools." },
  { title: "Interactive Comparison Matrix", href: "/compare/matrix", category: "Compare", desc: "Compare 2–5 platforms across 30 capabilities." },
  { title: "TCO Calculator", href: "/compare/tco", category: "Compare", desc: "3-year infrastructure vs licence cost planner." },
  { title: "Benchmark Centre", href: "/compare/benchmarks", category: "Compare", desc: "Project-run measurements and pending external tests." },
  { title: "Interoperability Guides", href: "/compare/interop", category: "Compare", desc: "Using ForensicNexus alongside Velociraptor, Autopsy, Plaso, KAPE." },
  { title: "Comparison Methodology", href: "/compare/methodology", category: "Compare", desc: "Status taxonomy, validation tiers and source rules." },
  { title: "Contribution Centre", href: "/contribute", category: "Open Source", desc: "Apache-2.0 contribution pathways and guardrails." },
  { title: "Alpha Tester Centre", href: "/contribute/testing", category: "Open Source", desc: "Windows, Linux, forensic, AI and accessibility testing tracks." },
  { title: "Engineering Roadmap", href: "/roadmap", category: "Open Source", desc: "Open Beta and Stable release gates." },
  { title: "Learning Academy", href: "/learn", category: "Resources", desc: "DFIR pathways and synthetic lab cases." },
  { title: "Help & Troubleshooting", href: "/help", category: "Resources", desc: "SmartScreen, runtime manifest, SHA-256, Ollama and RLS diagnostics." },
  { title: "Knowledge Base", href: "/knowledge-base", category: "Resources", desc: "Engineering articles on custody, RLS and AI grounding." },
  { title: "Case Studies", href: "/case-studies", category: "Resources", desc: "Reproducible synthetic laboratory investigations 01–05." },
  { title: "Release Changelog", href: "/changelog", category: "Resources", desc: "Verified release history and known limitations." },
  { title: "FAQ", href: "/faq", category: "Resources", desc: "Licensing, AI boundaries and download questions." },
  { title: "About ForensicNexus", href: "/about", category: "Project", desc: "Mission, stewardship and maintainer." },
];

function highlight(text: string, q: string) {
  if (!q) return text;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return text;
  return (
    <Fragment>
      {text.slice(0, i)}
      <mark style={{ background: "var(--brand-light)", color: "var(--text-primary)", borderRadius: 3 }}>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </Fragment>
  );
}

export function GlobalSearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const listId = useId();

  const index = useMemo<SearchResult[]>(() => {
    const docs = getPublishedDocs().map((d) => ({
      title: d.title,
      href: `/docs/${d.slug.join("/")}`,
      category: `Docs · ${d.sectionLabel}`,
      desc: d.description,
    }));
    const apis = OPENAPI_SUMMARY.endpoints.map((ep) => ({
      title: `${ep.method} ${ep.path}`,
      href: "/docs/api",
      category: "API Reference",
      desc: ep.summary || ep.description || "FastAPI OpenAPI endpoint",
    }));
    const compare = (products as Array<{ name: string; compare_slug?: string | null; category: string; primary_use_case: string }>)
      .filter((p) => p.compare_slug)
      .map((p) => ({
        title: `ForensicNexus vs ${p.name}`,
        href: `/compare/${p.compare_slug}`,
        category: "Compare",
        desc: `${p.category} — ${p.primary_use_case}`,
      }));
    const trust = (validation.controls as Array<{ control_id: string; capability: string | null; display_status: string }>).map((c) => ({
      title: `${c.control_id} — ${c.capability ?? "control"}`,
      href: "/trust",
      category: "Trust Centre",
      desc: `Status: ${c.display_status.replaceAll("_", " ").toLowerCase()}`,
    }));
    const kb = KB_ARTICLES.map((a) => ({
      title: a.title,
      href: `/knowledge-base/${a.slug}`,
      category: `Knowledge Base · ${a.category}`,
      desc: a.summary,
    }));
    return [...STATIC_PAGES, ...kb, ...docs, ...apis, ...compare, ...trust];
  }, []);

  const q = query.trim();
  const results = useMemo(() => {
    if (!q) return STATIC_PAGES.slice(0, 8);
    const needle = q.toLowerCase();
    return index.filter((item) => `${item.title} ${item.category} ${item.desc}`.toLowerCase().includes(needle)).slice(0, 12);
  }, [index, q]);

  useEffect(() => setActive(0), [q]);

  // Focus lifecycle: remember opener, restore on close.
  useEffect(() => {
    if (open) {
      returnFocusRef.current = document.activeElement as HTMLElement | null;
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prevOverflow;
        setQuery("");
        returnFocusRef.current?.focus?.();
      };
    }
  }, [open]);

  if (!open) return null;

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      router.push(results[active].href);
      onClose();
    } else if (e.key === "Tab") {
      const focusables = dialogRef.current?.querySelectorAll<HTMLElement>("input, button, a[href]");
      if (!focusables || focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  return (
    <div
      className="search-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{ position: "fixed", inset: 0, zIndex: 250, background: "rgba(16,24,40,0.42)", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "clamp(1rem, 8vh, 6rem) 1rem 1rem" }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search ForensicNexus website"
        onKeyDown={onKeyDown}
        style={{ width: "100%", maxWidth: 660, background: "#fff", border: "1px solid var(--border-strong)", borderRadius: 14, boxShadow: "0 24px 64px rgba(16,24,40,0.18)", overflow: "hidden" }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", padding: "0.85rem 1rem", borderBottom: "1px solid var(--border)" }}>
          <Search size={18} aria-hidden="true" style={{ color: "var(--text-muted)" }} />
          <input
            autoFocus
            type="search"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search docs, API, comparisons, trust controls…"
            aria-label="Search ForensicNexus"
            style={{ flex: 1, border: "none", outline: "none", fontSize: "0.96rem", color: "var(--text-primary)", background: "transparent" }}
          />
          <button type="button" onClick={onClose} aria-label="Close search" style={{ border: "1px solid var(--border)", background: "var(--background-secondary)", borderRadius: 6, padding: "0.25rem 0.45rem", cursor: "pointer", color: "var(--text-secondary)", display: "inline-flex" }}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <p aria-live="polite" className="sr-only">{results.length} results</p>
        <div style={{ maxHeight: "60vh", overflowY: "auto", padding: "0.5rem" }}>
          {results.length === 0 ? (
            <p style={{ padding: "1.25rem", textAlign: "center", color: "var(--text-muted)", margin: 0 }}>
              No results for &ldquo;{q}&rdquo;. Try a feature name, API path, gate ID (e.g. G-09) or tool name.
            </p>
          ) : (
            <ul id={listId} role="listbox" aria-label="Search results" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.25rem" }}>
              {results.map((item, i) => (
                <li key={`${item.category}-${item.href}-${item.title}`} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    onMouseEnter={() => setActive(i)}
                    tabIndex={-1}
                    style={{ display: "block", padding: "0.65rem 0.85rem", borderRadius: 8, textDecoration: "none", background: i === active ? "var(--background-brand)" : "transparent" }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", alignItems: "center" }}>
                      <strong style={{ color: "var(--text-primary)", fontSize: "0.92rem" }}>{highlight(item.title, q)}</strong>
                      <span className="badge badge-info" style={{ fontSize: "0.72rem" }}>{item.category}</span>
                    </div>
                    <p style={{ margin: "0.2rem 0 0 0", fontSize: "0.82rem", color: "var(--text-secondary)" }}>{highlight(item.desc, q)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
