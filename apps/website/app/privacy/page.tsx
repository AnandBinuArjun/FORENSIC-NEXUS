import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Notice",
  description:
    "Privacy notice for the ForensicNexus public website: zero tracking cookies, zero third-party ad scripts, and strict Referrer-Policy: no-referrer.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Privacy", path: "/privacy" },
        ])}
      />
      <section className="section">
        <div className="container">
          <p className="eyebrow">Privacy by Design</p>
          <h1 className="page-title">Website Privacy Notice</h1>
          <p className="lead">
            The ForensicNexus public website (<span className="mono">{SITE.url}</span>) is designed
            as a static, privacy-respecting technical resource.
          </p>

          <div className="panel">
            <ul style={{ paddingLeft: "1.15rem", margin: 0, color: "var(--nexus-text-secondary)" }}>
              <li><strong>No tracking cookies:</strong> This website does not set advertising or behavioural tracking cookies.</li>
              <li><strong>No third-party analytics or ad scripts:</strong> Enforced via strict Content Security Policy (<span className="mono">default-src &apos;self&apos;</span>).</li>
              <li><strong>No referrer leakage:</strong> Outbound links to GitHub or external resources are governed by <span className="mono">Referrer-Policy: no-referrer</span>.</li>
              <li><strong>Self-hosted software:</strong> ForensicNexus software runs entirely on infrastructure you control; cloud AI egress is disabled by default (<span className="mono">CLOUD_AI_ENABLED=false</span>).</li>
              <li><strong>Contact:</strong> Privacy enquiries may be sent to <a href={`mailto:${SITE.author.email}`}>{SITE.author.email}</a>.</li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
