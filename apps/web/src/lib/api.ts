export const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";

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
  request_id: string;
}

export interface EvidenceItem {
  id: string;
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
  status: "pending" | "verified" | "quarantined" | "disposed";
  legal_hold: boolean;
  retain_until?: string | null;
  current_custodian: string;
  created_by: string;
  created_at: string;
  verified_at?: string | null;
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

export interface CustodyChainResponse {
  evidence_id: string;
  chain_valid: boolean;
  uncheckpointed_tail_count: number;
  events: CustodyEventItem[];
  checkpoints: Array<{
    id: string;
    last_seq: number;
    head_event_hash: string;
    checkpoint_hash: string;
    key_id: string;
    external_ref: string;
    created_at: string;
  }>;
  public_keys: Record<string, string>;
}

export interface ProblemError {
  title: string;
  status: number;
  detail: string;
  request_id?: string;
}

export function makeIdempotencyKey(): string {
  return `fn-${crypto.randomUUID()}`;
}

export async function apiFetch<T>(
  path: string,
  token: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (options.method && options.method !== "GET" && !headers.has("Idempotency-Key")) {
    headers.set("Idempotency-Key", makeIdempotencyKey());
  }
  const resp = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  if (!resp.ok) {
    let detail = `HTTP ${resp.status}`;
    try {
      const prob = (await resp.json()) as ProblemError;
      detail = `${prob.title}: ${prob.detail}${prob.request_id ? ` (req: ${prob.request_id})` : ""}`;
    } catch {
      // ignore parse failure
    }
    throw new Error(detail);
  }
  return (await resp.json()) as T;
}
