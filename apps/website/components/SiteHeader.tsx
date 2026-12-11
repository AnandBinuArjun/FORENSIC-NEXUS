import Link from "next/link";
import { NAV_LINKS, SITE } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand-link" aria-label="ForensicNexus Home">
          <img
            src="/branding/forensicnexus-logo.svg"
            alt=""
            width={28}
            height={28}
            aria-hidden="true"
          />
          <span>{SITE.name}</span>
          <span className="brand-sub">v0.1.0-alpha</span>
        </Link>

        <nav className="nav-links" aria-label="Primary Navigation">
          {NAV_LINKS.map((item) => (
            <Link key={item.href} href={item.href} className="nav-link">
              {item.label}
            </Link>
          ))}
          <a
            href={SITE.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
            style={{ padding: "0.42rem 0.85rem", fontSize: "0.84rem" }}
          >
            GitHub
          </a>
        </nav>
      </div>
    </header>
  );
}
