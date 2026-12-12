import type { MetadataRoute } from "next";
import { getAllCompareSlugs } from "@/lib/comparison/queries";
import { getAllDocSlugs } from "@/lib/documentation/registry";
import { getAllKbSlugs } from "@/lib/knowledge-base/articles";
import { SITE } from "@/lib/site";

const KB_STATIC_ROUTES: Array<{ path: string; lastModified: string; changeFrequency: "weekly" | "monthly"; priority: number }> =
  getAllKbSlugs().map((slug) => ({
    path: `/knowledge-base/${slug}`,
    lastModified: "2026-12-12",
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

const DOCS_STATIC_ROUTES: Array<{ path: string; lastModified: string; changeFrequency: "weekly" | "monthly"; priority: number }> = [
  { path: "/demo", lastModified: "2026-12-12", changeFrequency: "monthly", priority: 0.9 },
  { path: "/changelog", lastModified: "2026-12-12", changeFrequency: "weekly", priority: 0.85 },
  { path: "/docs/api", lastModified: "2026-12-11", changeFrequency: "weekly", priority: 0.9 },
  { path: "/contribute", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.85 },
  { path: "/contribute/testing", lastModified: "2026-12-12", changeFrequency: "monthly", priority: 0.85 },
  { path: "/learn", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.85 },
  { path: "/help", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.85 },
  ...getAllDocSlugs().map((slug) => ({
    path: `/docs/${slug.join("/")}`,
    lastModified: "2026-12-11",
    changeFrequency: "monthly" as const,
    priority: 0.8,
  })),
];

const COMPARE_STATIC_ROUTES: Array<{ path: string; lastModified: string; changeFrequency: "weekly" | "monthly"; priority: number }> = [
  { path: "/compare", lastModified: "2026-12-11", changeFrequency: "weekly", priority: 0.9 },
  { path: "/compare/matrix", lastModified: "2026-12-11", changeFrequency: "weekly", priority: 0.9 },
  { path: "/compare/methodology", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.8 },
  { path: "/compare/sources", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.75 },
  { path: "/compare/open-source", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.85 },
  { path: "/compare/commercial", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.85 },
  { path: "/compare/tco", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.8 },
  { path: "/compare/benchmarks", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.8 },
  { path: "/compare/interop", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.8 },
  ...getAllCompareSlugs().map((slug) => ({
    path: `/compare/${slug}`,
    lastModified: "2026-12-11",
    changeFrequency: "monthly" as const,
    priority: 0.85,
  })),
];

const ROUTE_ENTRIES: Array<{ path: string; lastModified: string; changeFrequency: "weekly" | "monthly"; priority: number }> = [
  ...KB_STATIC_ROUTES,
  ...DOCS_STATIC_ROUTES,
  ...COMPARE_STATIC_ROUTES,
  { path: "", lastModified: "2026-12-11", changeFrequency: "weekly", priority: 1.0 },
  { path: "/download", lastModified: "2026-12-11", changeFrequency: "weekly", priority: 0.95 },
  { path: "/download/verify", lastModified: "2026-12-11", changeFrequency: "weekly", priority: 0.9 },
  { path: "/features", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.9 },
  { path: "/features/evidence-management", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.85 },
  { path: "/features/investigation-intelligence", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.85 },
  { path: "/features/reporting", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.85 },
  { path: "/desktop", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.85 },
  { path: "/enterprise", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.85 },
  { path: "/security", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.85 },
  { path: "/trust", lastModified: "2026-12-11", changeFrequency: "weekly", priority: 0.9 },
  { path: "/docs", lastModified: "2026-12-11", changeFrequency: "weekly", priority: 0.9 },
  { path: "/case-studies", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.8 },
  { path: "/screenshots", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.75 },
  { path: "/system-requirements", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.75 },
  { path: "/knowledge-base", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.8 },
  { path: "/faq", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.8 },
  { path: "/roadmap", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.75 },
  { path: "/about", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.75 },
  { path: "/privacy", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.6 },
  { path: "/license", lastModified: "2026-12-11", changeFrequency: "monthly", priority: 0.6 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTE_ENTRIES.map((entry) => ({
    url: `${SITE.url}${entry.path}`,
    lastModified: new Date(entry.lastModified),
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
  }));
}
