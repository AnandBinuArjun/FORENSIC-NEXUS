import type { Metadata } from "next";
import "./globals.css";
import { WorkspaceProvider } from "@/lib/workspace-context";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "ForensicNexus | NEXUS — Evidence Intelligence Studio",
  description:
    "Open-source, evidence-first digital forensics and incident response workstation. Evidence Before Intelligence. Verification Before Conclusion.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" data-density="comfortable">
      <body>
        <a href="#main-content" className="btn btn-primary skip-link">
          Skip to main content
        </a>
        <WorkspaceProvider>
          <AppShell>{children}</AppShell>
        </WorkspaceProvider>
      </body>
    </html>
  );
}
