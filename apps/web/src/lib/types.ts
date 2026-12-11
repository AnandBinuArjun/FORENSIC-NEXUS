export type ThemeMode = "dark" | "light" | "high-contrast";
export type DensityMode = "comfortable" | "compact";

export type CaseRole = "owner" | "custodian" | "examiner" | "reviewer" | "auditor";
export type EvidenceStatus = "pending" | "verified" | "quarantined" | "disposed";
export type FindingClassification = "observed_fact" | "inference" | "hypothesis" | "unknown";
export type ReportExportFormat = "json" | "markdown" | "html" | "pdf" | "docx";

export interface CaseItem {
  id: string;
  tenant_id: string;
  title: string;
  authority: string;
  scope: string;
  retention_days: number;
  status: string;
  created_by: string;
  created_at: string;
  request_id?: string;
}

export interface MembershipItem {
  tenant_id: string;
  case_id: string;
  subject: string;
  role: CaseRole;
  granted_by: string;
  created_at: string;
}

export interface AuditLogItem {
  id: string;
  actor: string;
  action: string;
  resource_type: string;
  resource_id: string;
  outcome: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface EvidenceItem {
  id: string;
  tenant_id?: string;
  case_id: string;
  source: Record<string, unknown>;
  upload_session_id: string;
  upload_url?: string | null;
  expected_sha256?: string | null;
  expected_size_bytes?: number | null;
  sha256?: string | null;
  size_bytes?: number | null;
  object_key?: string | null;
  object_version?: string | null;
  status: EvidenceStatus;
  legal_hold: boolean;
  retain_until?: string | null;
  current_custodian: string;
  created_by: string;
  created_at: string;
  verified_at?: string | null;
}

export interface EvidencePreviewResponse {
  evidence_id: string;
  offset: number;
  length: number;
  total_size_bytes: number;
  hex_dump: string;
  safe_ascii: string;
}

export interface CustodyEventItem {
  seq: number;
  schema_version: string;
  payload: Record<string, unknown>;
  prev_hash: string;
  event_hash: string;
  signature_b64: string;
  key_id: string;
  created_at: string;
}

export interface CustodyCheckpointItem {
  id: string;
  last_seq: number;
  head_event_hash: string;
  checkpoint_hash: string;
  key_id: string;
  external_ref: string;
  created_at: string;
}

export interface CustodyChainResponse {
  evidence_id: string;
  chain_valid: boolean;
  uncheckpointed_tail_count: number;
  events: CustodyEventItem[];
  checkpoints: CustodyCheckpointItem[];
  public_keys: Record<string, string>;
}

export interface MethodRegisterItem {
  method_id: string;
  method_version: string;
  tool_name: string;
  tool_version: string;
  supported_formats: string[];
  limitations: string;
  validation_status: string;
  reviewer?: string | null;
  approved_at?: string | null;
}

export interface RunItem {
  id: string;
  evidence_id: string;
  method_id: string;
  method_version: string;
  status: string;
  manifest: Record<string, unknown>;
  created_by: string;
  created_at: string;
  completed_at?: string | null;
}

export interface ArtefactItem {
  id: string;
  run_id: string;
  locator: Record<string, unknown>;
  payload: Record<string, unknown>;
  digest?: string;
  created_at?: string;
}

export interface EventItem {
  id: string;
  artefact_id: string;
  event_type: string;
  original_time: string | null;
  utc_time: string | null;
  uncertainty: Record<string, unknown>;
}

export interface FindingItem {
  id: string;
  revision: number;
  author: string;
  reviewer: string | null;
  status: string;
  body: Record<string, unknown>;
  created_at?: string;
  reviewed_at?: string | null;
}

export interface ReportItem {
  id: string;
  title: string;
  template_version?: string;
  manifest_hash: string;
  signature_b64?: string;
  key_id: string;
  created_by: string;
  created_at: string;
  content?: Record<string, unknown>;
}

export interface GraphNodeItem {
  id: string;
  entity_type: string;
  label: string;
  attributes?: Record<string, unknown>;
}

export interface GraphEdgeItem {
  id: string;
  source_node_id?: string;
  source_label: string;
  relation: string;
  target_node_id?: string;
  target_label: string;
  artefact_id: string;
  assertion_type: string;
  confidence: number;
}

export interface GraphResponse {
  case_id?: string;
  nodes: GraphNodeItem[];
  edges: GraphEdgeItem[];
}

export interface AIPolicyResponse {
  case_id: string;
  global_ai_mode: string;
  global_cloud_ai_enabled: boolean;
  case_cloud_ai_approved: boolean;
  approved_provider: string | null;
  approved_region: string | null;
  lawful_basis_ref: string | null;
}

export interface AIClaimItem {
  statement: string;
  assertion_type: string;
  artefact_id: string;
  locator?: Record<string, unknown>;
  uncertainty: string;
  alternative_explanations?: string[];
}

export interface AIResponse {
  status: string;
  human_review_required?: boolean;
  provider: string;
  model_version?: string;
  abstained: boolean;
  summary: string;
  claims: AIClaimItem[];
  injection_warnings: string[];
  redacted_excerpts_preview: Array<{ artefact_id: string; locator?: Record<string, unknown>; excerpt: string }>;
  request_id?: string;
}

export interface ProblemError {
  type?: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  request_id?: string;
}

export interface SessionIdentity {
  subject: string;
  tenantId: string;
  expiresAt: number | null;
}

export interface NotificationItem {
  id: string;
  level: "info" | "success" | "warning" | "error";
  title: string;
  detail?: string;
  timestamp: string;
}

export type VerificationState =
  | "VERIFIED"
  | "CONFIGURED"
  | "DEGRADED"
  | "UNVERIFIED"
  | "UNAVAILABLE"
  | "BLOCKED"
  | "FAILED"
  | "UNKNOWN"
  | "STALE";

export interface SecurityControlStatus {
  id: string;
  label: string;
  status: VerificationState;
  verification_source: string;
  verified_at: string;
  environment: string;
  summary: string;
  limitations: string;
}

export interface SecurityPostureResponse {
  environment: string;
  auth_mode: string;
  database_engine: "postgresql" | "sqlite" | "other";
  evidence_storage_backend: string;
  active_signing_key_id: string | null;
  cloud_ai_enabled: boolean;
  ai_mode: string;
  verified_at: string;
  controls: SecurityControlStatus[];
}
