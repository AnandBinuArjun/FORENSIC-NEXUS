export type CapabilityStatus =
  | "NATIVE_SUPPORTED"
  | "EXTERNAL_INTEGRATION"
  | "PARTIALLY_SUPPORTED"
  | "EXPERIMENTAL"
  | "IMPLEMENTED_UNVALIDATED"
  | "PLANNED"
  | "NOT_SUPPORTED"
  | "UNKNOWN"
  | "NOT_APPLICABLE";

export type ValidationStatus =
  | "OFFICIAL_DOCUMENTATION"
  | "SOURCE_CODE_INSPECTED"
  | "CI_VALIDATED"
  | "LAB_VALIDATED"
  | "INDEPENDENTLY_VALIDATED"
  | "NOT_VERIFIED";

export type ProductCategory =
  | "open_source_platform"
  | "commercial_suite"
  | "specialised_framework"
  | "external_engine"
  | "complementary_tool";

export interface SourceRecord {
  id: string;
  title: string;
  url: string;
  publisher: string;
  source_type: string;
  verified_at: string;
}

export interface ProductRecord {
  id: string;
  slug: string;
  compare_slug: string | null;
  name: string;
  vendor: string;
  category: ProductCategory;
  relationship: string;
  official_website: string;
  documentation_url: string;
  licence: string;
  pricing_model: string;
  edition: string;
  version: string;
  maturity: string;
  primary_use_case: string;
  supported_platforms: string[];
  deployment_models: string[];
  verified_at: string;
  strengths: string[];
  limitations: string[];
  when_to_use_together: string;
  source_ids: string[];
}

export interface CapabilityRecord {
  id: string;
  category: string;
  name: string;
  description: string;
}

export type EditorialStatus =
  | "DRAFT"
  | "RESEARCHED"
  | "SOURCE_CHECKED"
  | "TECHNICALLY_REVIEWED"
  | "APPROVED_FOR_PUBLICATION"
  | "STALE"
  | "RETRACTED";

export interface AssessmentRecord {
  product_id: string;
  product_edition: string;
  source_version: string;
  capability_id: string;
  status: CapabilityStatus;
  validation: ValidationStatus;
  editorial_status: EditorialStatus;
  confidence_level: "HIGH" | "MEDIUM" | "LOW";
  explanation: string;
  source_ids: string[];
  verified_at: string;
  next_review_due: string;
}

export const STATUS_META: Record<
  CapabilityStatus,
  { label: string; short: string; badgeClass: string; symbol: string }
> = {
  NATIVE_SUPPORTED: { label: "Native Supported", short: "Native", badgeClass: "badge-supported", symbol: "●" },
  EXTERNAL_INTEGRATION: { label: "External Engine", short: "External", badgeClass: "badge-info", symbol: "◈" },
  PARTIALLY_SUPPORTED: { label: "Partially Supported", short: "Partial", badgeClass: "badge-info", symbol: "◐" },
  EXPERIMENTAL: { label: "Experimental", short: "Experimental", badgeClass: "badge-experimental", symbol: "△" },
  IMPLEMENTED_UNVALIDATED: { label: "Implemented (Unvalidated)", short: "Unvalidated", badgeClass: "badge-alpha", symbol: "◇" },
  PLANNED: { label: "Planned", short: "Planned", badgeClass: "badge-alpha", symbol: "○" },
  NOT_SUPPORTED: { label: "Not Supported", short: "No", badgeClass: "badge-blocked", symbol: "✕" },
  UNKNOWN: { label: "Unknown / Unverified", short: "Unknown", badgeClass: "badge", symbol: "?" },
  NOT_APPLICABLE: { label: "Not Applicable", short: "N/A", badgeClass: "badge", symbol: "—" },
};
