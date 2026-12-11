import type { Metadata } from "next";
import { Geist, Geist_Mono, Manrope } from "next/font/google";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { JsonLd } from "@/components/JsonLd";
import { buildWebSiteSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} — Digital Investigations Built on Evidence`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  authors: [{ name: SITE.author.name, url: SITE.author.website }],
  creator: SITE.author.name,
  publisher: SITE.author.name,
  keywords: [
    "digital forensics",
    "incident response",
    "DFIR",
    "chain of custody",
    "open source forensics",
    "evidence preservation",
    "ForensicNexus",
    "local-first AI forensics",
    "PostgreSQL RLS",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_GB",
    url: SITE.url,
    siteName: SITE.name,
    title: `${SITE.name} — Digital Investigations Built on Evidence`,
    description: SITE.description,
    images: [
      {
        url: "/branding/forensicnexus-social-preview.png",
        width: 1280,
        height: 640,
        alt: "ForensicNexus — NEXUS Evidence Intelligence Studio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.name} — Digital Investigations Built on Evidence`,
    description: SITE.description,
    images: ["/branding/forensicnexus-social-preview.png"],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-GB"
      className={`${manrope.variable} ${geistSans.variable} ${geistMono.variable}`}
    >
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <JsonLd data={buildWebSiteSchema()} />
        <SiteHeader />
        <main id="main-content">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
