import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "ForensicNexus Desktop",
  description:
    "ForensicNexus Desktop built with Tauri 2, Rust, and a packaged Python FastAPI workstation runtime. Compare Remote Enterprise, Local Workstation, and Managed Lab modes.",
  alternates: { canonical: "/desktop" },
};

export default function DesktopPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Desktop", path: "/desktop" },
        ])}
      />
      <section className="section">
        <div className="container">
          <p className="eyebrow">Native Workstation Edition · Alpha</p>
          <h1 className="page-title">ForensicNexus Desktop</h1>
          <p className="lead">
            Built with Tauri 2, Rust, TypeScript, and a verified PyInstaller Python FastAPI sidecar.
            Designed with strict `withGlobalTauri: false` isolation, native OS credential storage,
            loopback-only IPC authentication, and dialog-only evidence file access.
          </p>

          <div className="grid-3" style={{ marginBottom: "2rem" }}>
            <div className="panel">
              <span className="badge badge-verified" style={{ marginBottom: "0.6rem" }}>
                Mode A · Implemented
              </span>
              <h3>Remote Enterprise Client</h3>
              <p>
                Connects over verified HTTPS/TLS to an existing ForensicNexus server with real
                connection state probing, OIDC discovery, and server-side PostgreSQL RLS.
              </p>
            </div>
            <div className="panel">
              <span className="badge badge-alpha" style={{ marginBottom: "0.6rem" }}>
                Mode B · Alpha Workstation
              </span>
              <h3>Local Investigator Workstation</h3>
              <p>
                Launches a hash-verified local Python FastAPI backend bound strictly to{" "}
                <span className="mono">127.0.0.1</span> with a per-launch 256-bit IPC token. Does
                not claim PostgreSQL RLS or compliance-mode WORM equivalence.
              </p>
            </div>
            <div className="panel">
              <span className="badge badge-blocked" style={{ marginBottom: "0.6rem" }}>
                Mode C · Planned
              </span>
              <h3>Managed Forensic Lab</h3>
              <p>
                Container-orchestrated local forensic adapters (Plaso, Sleuth Kit, Volatility 3)
                requiring local container runtime integration.
              </p>
            </div>
          </div>

          <div className="notice-banner">
            <strong>Current Desktop Release Status:</strong> Windows 11 x64 NSIS and MSI packaging
            pipelines are actively validated in GitHub Actions CI. Clean-machine installation testing
            and Windows Authenticode signing remain pending prior to the first public release.
          </div>

          <div className="cta-row" style={{ marginTop: "1.75rem" }}>
            <Link href="/download" className="btn btn-primary">
              Check Release Status
            </Link>
            <Link href="/system-requirements" className="btn btn-secondary">
              Workstation Requirements
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
