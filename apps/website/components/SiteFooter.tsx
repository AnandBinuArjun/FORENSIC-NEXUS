import Link from "next/link";
import { SITE } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-col">
            <h4>{SITE.name}</h4>
            <p style={{ margin: "0 0 0.75rem 0", color: "var(--nexus-text-secondary)" }}>
              {SITE.identity}. {SITE.tagline}
            </p>
            <span className="badge badge-alpha">{SITE.maturityLabel}</span>
          </div>

          <div className="footer-col">
            <h4>Product</h4>
            <ul>
              <li><Link href="/features">Features &amp; Workflow</Link></li>
              <li><Link href="/desktop">Desktop Edition</Link></li>
              <li><Link href="/enterprise">Enterprise Edition</Link></li>
              <li><Link href="/screenshots">Genuine Screenshots</Link></li>
              <li><Link href="/system-requirements">System Requirements</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Security &amp; Trust</h4>
            <ul>
              <li><Link href="/security">Security Architecture</Link></li>
              <li><Link href="/trust">Validation &amp; Trust Centre</Link></li>
              <li><Link href="/download">Downloads</Link></li>
              <li><Link href="/download/verify">Verify Signatures &amp; Hashes</Link></li>
              <li><Link href="/roadmap">Roadmap &amp; Blockers</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Documentation &amp; Legal</h4>
            <ul>
              <li><Link href="/knowledge-base">Knowledge Base</Link></li>
              <li><Link href="/faq">FAQ</Link></li>
              <li><Link href="/about">About &amp; Maintainer</Link></li>
              <li><Link href="/privacy">Privacy Notice</Link></li>
              <li><Link href="/license">Apache-2.0 Licence</Link></li>
              <li>
                <a href={SITE.wikiUrl} target="_blank" rel="noopener noreferrer">
                  GitHub Wiki
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <div>
            Created and maintained by{" "}
            <a href={SITE.author.website} target="_blank" rel="noopener noreferrer">
              {SITE.author.name}
            </a>{" "}
            (
            <a href={`mailto:${SITE.author.email}`}>{SITE.author.email}</a>
            ) · Licensed under{" "}
            <Link href="/license">{SITE.licence}</Link>.
          </div>
          <div>
            {SITE.philosophy} ·{" "}
            <a href="/llms.txt">llms.txt</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
