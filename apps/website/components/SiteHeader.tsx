"use client";

import Link from "next/link";
import { ChevronDown, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getReleasesManifest } from "@/lib/releases";
import { COMPARE_MENU, PRODUCT_MENU, RESOURCES_MENU, SITE, SOLUTIONS_MENU } from "@/lib/site";

type MenuKey = "product" | "solutions" | "compare" | "resources" | null;

const MENUS = {
  product: { label: "Product", items: PRODUCT_MENU },
  solutions: { label: "Solutions", items: SOLUTIONS_MENU },
  compare: { label: "Compare", items: COMPARE_MENU },
  resources: { label: "Resources", items: RESOURCES_MENU },
} as const;

export function SiteHeader() {
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const releases = getReleasesManifest();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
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
              ? `Pre-release ${releases.latest_release} (Windows x64 unsigned alpha) published on GitHub Releases.`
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
            <img
              src="/branding/forensicnexus-logo.svg"
              alt=""
              width={28}
              height={28}
              aria-hidden="true"
            />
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
            <Link
              href="/docs"
              className="nav-trigger"
              onClick={() => setOpenMenu(null)}
            >
              Documentation
            </Link>
          </nav>

          <div className="header-actions">
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{ minHeight: "40px", padding: "0.45rem 0.95rem", fontSize: "0.88rem" }}
            >
              GitHub
            </a>
            <Link
              href="/download"
              className="btn btn-primary"
              style={{ minHeight: "40px", padding: "0.45rem 1rem", fontSize: "0.88rem" }}
              onClick={() => setOpenMenu(null)}
            >
              Get ForensicNexus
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
          <div
            id={`mega-menu-${openMenu}`}
            className="mega-menu-panel"
            role="region"
            aria-label={`${MENUS[openMenu].label} menu`}
          >
            <div className="container">
              <div className="mega-grid">
                {MENUS[openMenu].items.map((item) => (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="mega-item"
                    onClick={() => setOpenMenu(null)}
                  >
                    <span className="mega-item-title">{item.title}</span>
                    <span className="mega-item-desc">{item.desc}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        <div
          id="mobile-navigation-drawer"
          className={`mobile-drawer ${mobileOpen ? "open" : ""}`}
        >
          <div className="container">
            <div style={{ display: "grid", gap: "1.25rem" }}>
              <div>
                <p className="eyebrow" style={{ marginBottom: "0.5rem" }}>Product</p>
                <div style={{ display: "grid", gap: "0.35rem" }}>
                  {PRODUCT_MENU.map((item) => (
                    <Link
                      key={item.title}
                      href={item.href}
                      style={{ padding: "0.45rem 0", color: "var(--text-primary)", fontWeight: 500 }}
                      onClick={() => setMobileOpen(false)}
                    >
                      {item.title}
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <p className="eyebrow" style={{ marginBottom: "0.5rem" }}>Compare</p>
                <div style={{ display: "grid", gap: "0.35rem" }}>
                  {COMPARE_MENU.map((item) => (
                    <Link
                      key={item.title}
                      href={item.href}
                      style={{ padding: "0.45rem 0", color: "var(--text-primary)", fontWeight: 500 }}
                      onClick={() => setMobileOpen(false)}
                    >
                      {item.title}
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <p className="eyebrow" style={{ marginBottom: "0.5rem" }}>Resources &amp; Docs</p>
                <div style={{ display: "grid", gap: "0.35rem" }}>
                  <Link
                    href="/docs"
                    style={{ padding: "0.45rem 0", color: "var(--text-primary)", fontWeight: 500 }}
                    onClick={() => setMobileOpen(false)}
                  >
                    Documentation
                  </Link>
                  {RESOURCES_MENU.map((item) => (
                    <Link
                      key={item.title}
                      href={item.href}
                      style={{ padding: "0.45rem 0", color: "var(--text-primary)", fontWeight: 500 }}
                      onClick={() => setMobileOpen(false)}
                    >
                      {item.title}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="cta-row">
                <Link
                  href="/download"
                  className="btn btn-primary"
                  onClick={() => setMobileOpen(false)}
                >
                  Get ForensicNexus
                </Link>
                <a
                  href={SITE.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                >
                  View on GitHub
                </a>
              </div>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
