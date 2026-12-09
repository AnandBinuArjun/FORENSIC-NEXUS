import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ForensicNexus | DFIR Workspace",
  description: "Evidence-first digital forensics and incident response workspace",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main-content" className="btn" style={{ position: "absolute", left: "-9999px" }}>
          Skip to main content
        </a>
        <header
          style={{
            borderBottom: "1px solid var(--border)",
            background: "var(--surface)",
            padding: "0.75rem 1.25rem",
          }}
        >
          <div
            style={{
              maxWidth: "1280px",
              margin: "0 auto",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "1rem",
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <span style={{ color: "var(--accent)", fontWeight: 700, fontSize: "1.05rem" }}>
                ForensicNexus
              </span>
              <span className="badge">DFIR Workspace</span>
            </div>
            <nav aria-label="Primary navigation" style={{ display: "flex", gap: "0.75rem" }}>
              <a href="/" className="btn">
                Cases
              </a>
            </nav>
          </div>
        </header>
        <main id="main-content" className="container">
          {children}
        </main>
      </body>
    </html>
  );
}
