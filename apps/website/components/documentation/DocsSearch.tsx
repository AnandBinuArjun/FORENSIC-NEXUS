"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { getPublishedDocs, OPENAPI_SUMMARY } from "@/lib/documentation/registry";

interface SearchHit {
  title: string;
  subtitle: string;
  href: string;
  badge: string;
}

export function DocsSearch() {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === "Escape" && document.activeElement === inputRef.current) {
        setQuery("");
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const allItems = useMemo<SearchHit[]>(() => {
    const docs = getPublishedDocs().map((d) => ({
      title: d.title,
      subtitle: `${d.sectionLabel} · ${d.description}`,
      href: `/docs/${d.slug.join("/")}`,
      badge: d.sectionLabel,
    }));
    const apis = OPENAPI_SUMMARY.endpoints.map((ep) => ({
      title: `${ep.method} ${ep.path}`,
      subtitle: ep.summary,
      href: `/docs/api#${ep.method.toLowerCase()}-${ep.path.replace(/[^a-zA-Z0-9]/g, "-")}`,
      badge: "API",
    }));
    return [
      ...docs,
      { title: "Interactive API Reference (OpenAPI 3.1)", subtitle: `${OPENAPI_SUMMARY.endpoint_count} endpoints generated from contracts/openapi.json`, href: "/docs/api", badge: "API" },
      { title: "ForensicNexus Learning Academy", subtitle: "5 progressive DFIR learning pathways and guided lab exercises", href: "/learn", badge: "Academy" },
      { title: "Help & Troubleshooting Centre", subtitle: "SmartScreen, SHA-256 mismatch, backend startup, Ollama & diagnostics", href: "/help", badge: "Help" },
      ...apis,
    ];
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allItems
      .filter((item) => item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q))
      .slice(0, 8);
  }, [query, allItems]);

  return (
    <div style={{ position: "relative", marginBottom: "1.5rem" }}>
      <label htmlFor="docs-global-search" className="eyebrow" style={{ display: "block", marginBottom: "0.35rem" }}>
        Search Documentation, API Endpoints &amp; Glossary (Ctrl+K)
      </label>
      <div style={{ position: "relative" }}>
        <Search
          size={16}
          aria-hidden="true"
          style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }}
        />
        <input
          ref={inputRef}
          id="docs-global-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search guides, SHA-256, RLS, Ollama, /api/v1/cases, Ed25519…"
          style={{
            width: "100%",
            minHeight: "46px",
            padding: "0.55rem 0.9rem 0.55rem 2.4rem",
            borderRadius: "8px",
            border: "1px solid var(--border-strong)",
            background: "var(--bg-surface)",
            color: "var(--text-primary)",
            font: "inherit",
          }}
        />
      </div>

      {query.trim() && (
        <div
          role="region"
          aria-label="Documentation search results"
          aria-live="polite"
          className="editorial-box"
          style={{ marginTop: "0.5rem", padding: "0.75rem" }}
        >
          {matches.length === 0 ? (
            <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-muted)" }}>
              No documentation matches &quot;{query}&quot;. Try searching for installation, custody, RLS, Ollama, or reports.
            </p>
          ) : (
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.45rem" }}>
              {matches.map((hit) => (
                <li key={`${hit.href}-${hit.title}`}>
                  <Link
                    href={hit.href}
                    onClick={() => setQuery("")}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                      gap: "0.75rem",
                      padding: "0.5rem 0.65rem",
                      borderRadius: "6px",
                      background: "var(--bg-canvas)",
                    }}
                  >
                    <span>
                      <strong style={{ color: "var(--text-primary)" }}>{hit.title}</strong>
                      <span style={{ display: "block", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                        {hit.subtitle}
                      </span>
                    </span>
                    <span className="badge badge-info" style={{ flexShrink: 0 }}>{hit.badge}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
