import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsShell } from "@/components/documentation/DocsShell";
import { JsonLd } from "@/components/JsonLd";
import { getAllDocSlugs, getDocBySlug } from "@/lib/documentation/registry";
import { buildBreadcrumbSchema } from "@/lib/schema";
import { SITE } from "@/lib/site";

interface PageProps {
  params: Promise<{ slug: string[] }>;
}

export function generateStaticParams() {
  return getAllDocSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getDocBySlug(slug);
  if (!article) {
    return { title: "Documentation Not Found" };
  }
  const canonicalPath = `/docs/${article.slug.join("/")}`;
  return {
    title: `${article.title} — ${article.sectionLabel} Docs`,
    description: article.description,
    alternates: { canonical: canonicalPath },
  };
}

export default async function DocArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article = getDocBySlug(slug);
  if (!article) {
    notFound();
  }

  const canonicalPath = `/docs/${article.slug.join("/")}`;
  const techArticleSchema = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: article.title,
    description: article.description,
    dateModified: article.lastReviewed,
    version: article.productVersion,
    url: `${SITE.url}${canonicalPath}`,
    author: {
      "@type": "Person",
      name: SITE.author.name,
      url: SITE.author.website,
    },
    publisher: {
      "@type": "Organization",
      name: SITE.name,
      url: SITE.url,
    },
  };

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Documentation", path: "/docs" },
          { name: article.title, path: canonicalPath },
        ])}
      />
      <JsonLd data={techArticleSchema} />
      <DocsShell article={article} />
    </>
  );
}
