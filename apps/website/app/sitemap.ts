import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

const ROUTES = [
  "",
  "/download",
  "/download/verify",
  "/features",
  "/features/evidence-management",
  "/features/investigation-intelligence",
  "/features/reporting",
  "/desktop",
  "/enterprise",
  "/security",
  "/trust",
  "/docs",
  "/case-studies",
  "/screenshots",
  "/system-requirements",
  "/knowledge-base",
  "/faq",
  "/roadmap",
  "/about",
  "/privacy",
  "/license",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return ROUTES.map((route) => ({
    url: `${SITE.url}${route}`,
    lastModified: now,
    changeFrequency: route === "" || route === "/download" ? "weekly" : "monthly",
    priority: route === "" ? 1.0 : route === "/download" || route === "/features" || route === "/docs" ? 0.9 : 0.75,
  }));
}
