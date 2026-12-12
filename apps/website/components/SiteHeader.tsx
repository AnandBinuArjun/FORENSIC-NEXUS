"use client";

import Link from "next/link";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { GlobalSearchDialog } from "@/components/GlobalSearchDialog";
import { getReleasesManifest } from "@/lib/releases";
import { COMPARE_MENU, OPEN_SOURCE_MENU, PRODUCT_MENU, RESOURCES_MENU, SITE, SOLUTIONS_MENU } from "@/lib/site";

type MenuKey = "product" | "solutions" | "resources" | "openSource" | "compare" | null;

const MENUS = {
  product: { label: "Product", items: PRODUCT_MENU },
  solutions: { label: "Solutions", items: SOLUTIONS_MENU },
  resources: { label: "Resources", items: RESOURCES_MENU },
  openSource: { label: "Open Source", items: OPEN_SOURCE_MENU },
  compare: { label: "Compare", items: COMPARE_MENU },
} as const;

export function SiteHeader() {
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const releases = getReleasesManifest();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpenMenu(null);
        setSearchOpen((prev) => !prev);
        return;
      }
      if (event.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
        setSearchOpen(false);
      }
    }
    function handleClickOutside(event: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const toggleMenu = (key: Exclude<MenuKey, null>) => {
    setOpenMenu((prev) => (prev === key ? null : key));
  };

  return (
    <>
      <div className="announcement-bar" role="region" aria-label="Release classification notice">
        <div className="container announcement-inner">
          <span>
            <strong>{SITE.maturityLabel}</strong> — Free &amp; Open-Source (Apache-2.0).{" "}
            {releases.published_release_count > 0 && releases.latest_release
              ? `Pre-release ${releases.latest_release} (Windows x64 unsigned alpha) verified via SHA-256, Sigstore & SLSA.`
              : "Public installers await release approval."}
          </span>
          <Link href={releases.published_release_count > 0 ? "/download" : "/trust"}>
            {releases.published_release_count > 0 ? "Download & Verify →" : "Inspect Trust Centre →"}
          </Link>
        </div>
      </div>

      <header className="site-header" ref={headerRef}>
        <div className="container header-inner">
          <Link
            href="/"
            className="brand-link"
            aria-label="ForensicNexus Home"
            onClick={() => {
              setOpenMenu(null);
              setMobileOpen(false);
            }}
          >
            <img src="/branding/forensicnexus-logo.svg" alt="" width={28} height={28} aria-hidden="true" />
            <span>{SITE.name}</span>
          </Link>

          <nav className="desktop-nav" aria-label="Primary Navigation">
            {(Object.keys(MENUS) as Array<Exclude<MenuKey, null>>).map((key) => {
              const isOpen = openMenu === key;
              return (
                <button
                  key={key}
                  type="button"
                  className="nav-trigger"
                  aria-expanded={isOpen}
                  aria-controls={`mega-menu-${key}`}
                  onClick={() => toggleMenu(key)}
                >
                  <span>{MENUS[key].label}</span>
                  <ChevronDown
                    size={15}
                    aria-hidden="true"
                    style={{
                      transform: isOpen ? "rotate(180deg)" : "none",
                      transition: "transform 160ms ease",
                    }}
                  />
                </button>
              );
            })}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary"
              aria-label="Search website (Ctrl+K)"
              onClick={() => {
                setOpenMenu(null);
                setSearchOpen(true);
              }}
              style={{ minHeight: "40px", padding: "0.45rem 0.75rem", fontSize: "0.86rem", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
            >
              <Search size={15} aria-hidden="true" />
              <span>Search</span>
              <kbd className="mono" style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Ctrl K</kbd>
            </button>
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{ minHeight: "40px", padding: "0.45rem 0.9rem", fontSize: "0.86rem" }}
            >
              GitHub
            </a>
            <Link
              href="/download"
              className="btn btn-primary"
              style={{ minHeight: "40px", padding: "0.45rem 0.95rem", fontSize: "0.86rem" }}
              onClick={() => setOpenMenu(null)}
            >
              Download
            </Link>
          </div>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>

        {openMenu && (
          <div id={`mega-menu-${openMenu}`} className="mega-panel" role="region" aria-label={`${MENUS[openMenu].label} menu`}>
            <div className="container">
              <div className="mega-grid">
                {MENUS[openMenu].items.map((item) => (
                  <Link key={item.href + item.title} href={item.href} className="mega-item" onClick={() => setOpenMenu(null)}>
                    <strong>{item.title}</strong>
                    <span>{item.desc}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {mobileOpen && (
          <div id="mobile-navigation-drawer" className="mobile-drawer" role="region" aria-label="Mobile Navigation">
            <div className="container" style={{ display: "grid", gap: "1.25rem", padding: "1.25rem 0 2rem" }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setMobileOpen(false);
                  setSearchOpen(true);
                }}
              >
                Search Documentation &amp; Site
              </button>
              {(Object.keys(MENUS) as Array<Exclude<MenuKey, null>>).map((key) => (
                <div key={key}>
                  <p className="eyebrow" style={{ marginBottom: "0.45rem" }}>{MENUS[key].label}</p>
                  <div style={{ display: "grid", gap: "0.45rem" }}>
                    {MENUS[key].items.map((item) => (
                      <Link
                        key={item.href + item.title}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        style={{ color: "var(--text-primary)", fontWeight: 500, fontSize: "0.94rem" }}
                      >
                        {item.title}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", paddingTop: "0.5rem", borderTop: "1px solid var(--border)" }}>
                <Link href="/download" className="btn btn-primary" onClick={() => setMobileOpen(false)}>
                  Download ForensicNexus
                </Link>
                <a href={SITE.repoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                  GitHub
                </a>
              </div>
            </div>
          </div>
        )}
      </header>

      <GlobalSearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
