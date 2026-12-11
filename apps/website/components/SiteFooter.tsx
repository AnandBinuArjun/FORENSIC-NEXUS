import Link from "next/link";
import { SITE } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-col">
            <Link
              href="/"
              className="brand-link"
              style={{ color: "var(--text-on-dark)", marginBottom: "0.85rem" }}
            >
              <img
                src="/branding/forensicnexus-logo.svg"
                alt=""
                width={26}
                height={26}
                aria-hidden="true"
              />
              <span>{SITE.name}</span>
            </Link>
            <p style={{ margin: "0 0 1rem 0", lineHeight: 1.6 }}>
              Open-source, evidence-first Digital Forensics &amp; Incident Response platform.{" "}
              {SITE.tagline}
            </p>
            <span className="badge" style={{ background: "#11161e", borderColor: "#2a3441", color: "#76e6cf" }}>
              Apache-2.0 · v0.1.0-alpha
            </span>
          </div>

          <div className="footer-col">
            <h4>Product</h4>
            <ul>
              <li><Link href="/features">Overview</Link></li>
              <li><Link href="/features/evidence-management">Evidence Management</Link></li>
              <li><Link href="/desktop">Desktop</Link></li>
              <li><Link href="/enterprise">Enterprise</Link></li>
              <li><Link href="/download">Download</Link></li>
              <li><Link href="/compare">Compare Platforms</Link></li>
              <li><Link href="/roadmap">Roadmap</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Resources</h4>
            <ul>
              <li><Link href="/docs">Documentation Centre</Link></li>
              <li><Link href="/learn">Learning Academy</Link></li>
              <li><Link href="/help">Help &amp; Troubleshooting</Link></li>
              <li><Link href="/docs/glossary">Technical Glossary</Link></li>
              <li><Link href="/knowledge-base">Knowledge Base &amp; Blog</Link></li>
              <li><Link href="/case-studies">Case Studies</Link></li>
              <li><Link href="/screenshots">Screenshots</Link></li>
              <li><Link href="/faq">FAQ</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Developers</h4>
            <ul>
              <li><Link href="/docs/api">Interactive API Reference</Link></li>
              <li><Link href="/docs/contributing/getting-started">Contribution Centre</Link></li>
              <li><a href={SITE.repoUrl} target="_blank" rel="noopener noreferrer">GitHub Repository</a></li>
              <li><a href={`${SITE.repoUrl}/blob/main/ARCHITECTURE.md`} target="_blank" rel="noopener noreferrer">Architecture</a></li>
              <li><a href={SITE.issuesUrl} target="_blank" rel="noopener noreferrer">Issue Tracker</a></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Trust</h4>
            <ul>
              <li><Link href="/trust">Trust Centre</Link></li>
              <li><Link href="/security">Security Architecture</Link></li>
              <li><Link href="/download/verify">Release Verification</Link></li>
              <li><a href={`${SITE.repoUrl}/blob/main/AI_GOVERNANCE.md`} target="_blank" rel="noopener noreferrer">AI Governance</a></li>
              <li><Link href="/privacy">Privacy Notice</Link></li>
              <li><Link href="/license">Apache-2.0 Licence</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Project</h4>
            <ul>
              <li><Link href="/about">About ForensicNexus</Link></li>
              <li><a href={SITE.author.website} target="_blank" rel="noopener noreferrer">Developer ({SITE.author.name})</a></li>
              <li><a href={SITE.wikiUrl} target="_blank" rel="noopener noreferrer">GitHub Wiki</a></li>
              <li><a href={`mailto:${SITE.author.email}`}>Contact Maintainer</a></li>
              <li><a href="/llms.txt">llms.txt</a></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <div>
            © 2026{" "}
            <a href={SITE.author.website} target="_blank" rel="noopener noreferrer">
              {SITE.author.name}
            </a>{" "}
            (<a href={`mailto:${SITE.author.email}`}>{SITE.author.email}</a>) · Licensed under{" "}
            <Link href="/license">Apache-2.0</Link>.
          </div>
          <div>{SITE.philosophy}</div>
        </div>
      </div>
    </footer>
  );
}
