import { SITE } from "./site";

export function buildAuthorSchema() {
  return {
    "@type": "Person",
    name: SITE.author.name,
    url: SITE.author.website,
    email: `mailto:${SITE.author.email}`,
    sameAs: [SITE.author.github, SITE.author.website],
  };
}

export function buildWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    alternateName: SITE.identity,
    url: SITE.url,
    description: SITE.description,
    inLanguage: "en-GB",
    author: buildAuthorSchema(),
  };
}

export function buildSoftwareApplicationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE.name,
    alternateName: SITE.identity,
    applicationCategory: "SecurityApplication",
    operatingSystem: "Windows 11, Linux, macOS",
    softwareVersion: SITE.version,
    license: "https://www.apache.org/licenses/LICENSE-2.0",
    url: SITE.url,
    codeRepository: SITE.repoUrl,
    description: SITE.description,
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    author: buildAuthorSchema(),
  };
}

export function buildSoftwareSourceCodeSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: SITE.name,
    codeRepository: SITE.repoUrl,
    programmingLanguage: ["Python", "TypeScript", "Rust", "SQL"],
    runtimePlatform: ["Next.js", "FastAPI", "Tauri 2", "PostgreSQL"],
    license: "https://www.apache.org/licenses/LICENSE-2.0",
    version: SITE.version,
    author: buildAuthorSchema(),
  };
}

export function buildBreadcrumbSchema(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${SITE.url}${item.path}`,
    })),
  };
}

export function buildFaqSchema(entries: Array<{ question: string; answer: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map((entry) => ({
      "@type": "Question",
      name: entry.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: entry.answer,
      },
    })),
  };
}
