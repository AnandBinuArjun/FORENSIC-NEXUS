import assessmentsData from "@/content/comparisons/assessments.json";
import capabilitiesData from "@/content/comparisons/capabilities.json";
import productsData from "@/content/comparisons/products.json";
import sourcesData from "@/content/comparisons/sources.json";
import type {
  AssessmentRecord,
  CapabilityRecord,
  ProductRecord,
  SourceRecord,
} from "./types";

export const PRODUCTS: ProductRecord[] = productsData as ProductRecord[];
export const CAPABILITIES: CapabilityRecord[] = capabilitiesData as CapabilityRecord[];
export const ASSESSMENTS: AssessmentRecord[] = assessmentsData as AssessmentRecord[];
export const SOURCES: SourceRecord[] = sourcesData as SourceRecord[];

export function getComparedProducts(): ProductRecord[] {
  const assessedIds = new Set(ASSESSMENTS.map((a) => a.product_id));
  return PRODUCTS.filter((p) => assessedIds.has(p.id));
}

export function getComplementaryProducts(): ProductRecord[] {
  const assessedIds = new Set(ASSESSMENTS.map((a) => a.product_id));
  return PRODUCTS.filter((p) => !assessedIds.has(p.id));
}

export function getProductById(id: string): ProductRecord | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function getProductByCompareSlug(slug: string): ProductRecord | undefined {
  return PRODUCTS.find((p) => p.compare_slug === slug);
}

export function getAllCompareSlugs(): string[] {
  return PRODUCTS.map((p) => p.compare_slug).filter((s): s is string => Boolean(s));
}

export function getSourceById(id: string): SourceRecord | undefined {
  return SOURCES.find((s) => s.id === id);
}

export function getAssessment(productId: string, capabilityId: string): AssessmentRecord | undefined {
  return ASSESSMENTS.find(
    (a) =>
      a.product_id === productId &&
      a.capability_id === capabilityId &&
      a.editorial_status === "APPROVED_FOR_PUBLICATION"
  );
}

export function getCategories(): string[] {
  return Array.from(new Set(CAPABILITIES.map((c) => c.category)));
}

export function getLatestVerificationDate(): string {
  const dates = PRODUCTS.map((p) => p.verified_at).sort();
  return dates[dates.length - 1] ?? "2026-12-11";
}
