"use client";

import Link from "next/link";
import { Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { getPublishedDocs, OPENAPI_SUMMARY } from "@/lib/documentation/registry";

interface SearchResult {
  title: string;
  href: string;
  category: string;
  desc: string;
}

const STATIC_PAGES: SearchResult[] = [
  { title: "Guided Product Demo (8-Step Walkthrough)", href: "/demo", category: "Product", desc: "Read-only investigation demo on synthetic lab fixtures." },
  { title: "Download ForensicNexus & Verify", href: "/download", category: "Download", desc: "Verified Windows x64 alpha installers, SHA-256, Sigstore & SLSA." },
  { title: "Local Browser Checksum Verifier", href: "/download/verify", category: "Download", desc: "Verify downloaded installer SHA-256 locally in your browser." },
  { title: "Trust Centre 2.0", href: "/trust", category: "Trust", desc: "Live validation register, 24 release gates, and honest limitations." },
  { title: "Security Architecture", href: "/security", category: "Trust", desc: "PostgreSQL FORCE RLS, worker isolation, and responsible disclosure." },
  { title: "Comparison Centre & Interactive Matrix", href: "/compare/matrix", category: "Compare", desc: "Compare ForensicNexus against 19 DFIR platforms across 30 capabilities." },
  { title: "TCO Calculator", href: "/compare/tco", category: "Compare", desc: "3-year infrastructure vs commercial licence cost planner." },
  { title: "Contribution Centre", href: "/contribute", category: "Open Source", desc: "Apache-2.0 contribution pathways and AGENTS.md guardrails." },
  { title: "Alpha Tester Centre", href: "/contribute/testing", category: "Open Source", desc: "Structured Windows, Linux, DFIR, and accessibility testing tracks." },
  { title: "Learning Academy", href: "/learn", category: "Resources", desc: "Progressive DFIR pathways and synthetic lab cases 01–05." },
  { title: "Help & Troubleshooting Centre", href: "/help", category: "Resources", desc: "SmartScreen, runtime manifest, SHA-256, Ollama & RLS diagnostics." },
  { title: "Release Changelog", href: "/changelog", category: "Resources", desc: "Verified release history and known limitations." },
  { title: "Engineering Roadmap", href: "/roadmap", category: "Open Source", desc: "Open Beta and Stable release gates." },
];

export function GlobalSearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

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
    return [...STATIC_PAGES, ...docs, ...apis];
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return STATIC_PAGES.slice(0, 8);
    return index
      .filter((item) => `${item.title} ${item.category} ${item.desc}`.toLowerCase().includes(q))
      .slice(0, 12);
  }, [index, query]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery("");
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search ForensicNexus website"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 250,
        background: "rgba(16, 24, 40, 0.42)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        padding: "clamp(3rem, 8vh, 6rem) 1rem 1rem",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "660px",
          background: "#ffffff",
          border: "1px solid var(--border-strong)",
          borderRadius: "14px",
          boxShadow: "0 24px 64px rgba(16, 24, 40, 0.18)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.65rem",
            padding: "0.85rem 1rem",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <Search size={18} aria-hidden="true" style={{ color: "var(--text-muted)" }} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search documentation, API endpoints, demo, downloads, comparisons..."
            aria-label="Search ForensicNexus"
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              fontSize: "0.96rem",
              color: "var(--text-primary)",
              background: "transparent",
            }}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            style={{
              border: "1px solid var(--border)",
              background: "var(--background-secondary)",
              borderRadius: "6px",
              padding: "0.25rem 0.45rem",
              cursor: "pointer",
              color: "var(--text-secondary)",
              display: "inline-flex",
              alignItems: "center",
            }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div style={{ maxHeight: "60vh", overflowY: "auto", padding: "0.5rem" }}>
          {results.length === 0 ? (
            <p style={{ padding: "1.25rem", textAlign: "center", color: "var(--text-muted)", margin: 0 }}>
              No matching pages, guides, or API endpoints found.
            </p>
          ) : (
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.25rem" }}>
              {results.map((item) => (
                <li key={`${item.category}-${item.href}-${item.title}`}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    style={{
                      display: "block",
                      padding: "0.65rem 0.85rem",
                      borderRadius: "8px",
                      textDecoration: "none",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", alignItems: "center" }}>
                      <strong style={{ color: "var(--text-primary)", fontSize: "0.92rem" }}>{item.title}</strong>
                      <span className="badge badge-info" style={{ fontSize: "0.72rem" }}>
                        {item.category}
                      </span>
                    </div>
                    <p style={{ margin: "0.2rem 0 0 0", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                      {item.desc}
                    </p>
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
