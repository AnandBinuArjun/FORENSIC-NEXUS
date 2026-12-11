export type DocFeatureStatus =
  | "AVAILABLE"
  | "ALPHA"
  | "EXPERIMENTAL"
  | "IMPLEMENTED_UNVALIDATED"
  | "EXTERNAL_INTEGRATION"
  | "PLANNED";

export type DocValidationStatus =
  | "SOURCE_INSPECTED"
  | "AUTOMATED_TEST_VALIDATED"
  | "LAB_VALIDATED"
  | "INDEPENDENTLY_VALIDATED"
  | "NOT_VERIFIED";

export type DocPublicationStatus = "PUBLISHED" | "DRAFT" | "STALE" | "DEPRECATED";

export interface DocSectionBlock {
  id: string;
  heading: string;
  paragraphs: string[];
  code?: { label: string; content: string };
  bullets?: string[];
  callout?: { tone: "warn" | "info"; title: string; text: string };
}

export interface DocArticle {
  slug: string[];
  section: string;
  sectionLabel: string;
  title: string;
  description: string;
  audience: string[];
  editions: string[];
  productVersion: string;
  featureStatus: DocFeatureStatus;
  validationStatus: DocValidationStatus;
  documentationStatus: DocPublicationStatus;
  lastReviewed: string;
  sourceFiles: string[];
  prerequisites: string[];
  screenshot?: { src: string; alt: string; caption: string };
  blocks: DocSectionBlock[];
  relatedSlugs: string[];
  githubEditPath: string;
}

export interface OpenApiEndpoint {
  method: string;
  path: string;
  summary: string;
  description: string;
  tags: string[];
  parameters: Array<{ name: string; in: string; required: boolean }>;
  responses: string[];
  requires_auth: boolean;
}

export interface OpenApiSummary {
  schema_version: string;
  source_file: string;
  openapi_version: string;
  api_title: string;
  api_version: string;
  endpoint_count: number;
  endpoints: OpenApiEndpoint[];
}
