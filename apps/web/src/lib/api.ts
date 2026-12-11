import type {
  ProblemError,
  ReportExportFormat,
  SessionIdentity,
} from "@/lib/types";

export * from "@/lib/types";

export const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly title: string;
  public readonly detail: string;
  public readonly requestId?: string;

  constructor(problem: ProblemError) {
    const suffix = problem.request_id ? ` (req: ${problem.request_id})` : "";
    super(`${problem.title}: ${problem.detail}${suffix}`);
    this.name = "ApiClientError";
    this.status = problem.status;
    this.title = problem.title;
    this.detail = problem.detail;
    this.requestId = problem.request_id;
  }
}

export function makeIdempotencyKey(): string {
  return `fn-${crypto.randomUUID()}`;
}

/**
 * Decodes JWT payload claims strictly for UI display (subject, tenant badge, expiry indicator).
 * Never used for authorisation decisions — all RBAC and RLS are enforced server-side.
 */
export function decodeJwtDisplayClaims(token: string): SessionIdentity | null {
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = atob(padded);
    const payload = JSON.parse(json) as Record<string, unknown>;
    const subject = typeof payload.sub === "string" && payload.sub.trim() ? payload.sub : "authenticated-user";
    const tenantId =
      typeof payload.tenant_id === "string" && payload.tenant_id.trim()
        ? payload.tenant_id
        : typeof payload.tid === "string" && payload.tid.trim()
          ? payload.tid
          : "default";
    const expiresAt = typeof payload.exp === "number" ? payload.exp * 1000 : null;
    return { subject, tenantId, expiresAt };
  } catch {
    return { subject: "oidc-session", tenantId: "tenant-scoped", expiresAt: null };
  }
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

  let resp: Response;
  try {
    resp = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    throw new ApiClientError({
      title: "Network Error",
      status: 0,
      detail: `Unable to reach ForensicNexus API at ${API_BASE}. Check backend availability.`,
    });
  }

  if (!resp.ok) {
    let problem: ProblemError = {
      title: `HTTP ${resp.status}`,
      status: resp.status,
      detail: resp.statusText || "Request failed",
    };
    try {
      const parsed = (await resp.json()) as Partial<ProblemError>;
      if (parsed.title || parsed.detail) {
        problem = {
          title: parsed.title ?? `HTTP ${resp.status}`,
          status: parsed.status ?? resp.status,
          detail: parsed.detail ?? resp.statusText ?? "Request failed",
          request_id: parsed.request_id,
          type: parsed.type,
        };
      }
    } catch {
      // keep default problem
    }
    throw new ApiClientError(problem);
  }
  return (await resp.json()) as T;
}

export async function downloadSignedReport(
  caseId: string,
  reportId: string,
  format: ReportExportFormat,
  token: string,
): Promise<{ filename: string; manifestSha256: string | null; documentSha256: string | null }> {
  const resp = await fetch(
    `${API_BASE}/api/v1/cases/${encodeURIComponent(caseId)}/reports/${encodeURIComponent(reportId)}/export?format=${format}`,
    {
      method: "GET",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    },
  );
  if (!resp.ok) {
    throw new ApiClientError({
      title: `Export Failed (${resp.status})`,
      status: resp.status,
      detail: `Unable to export report in ${format.toUpperCase()} format.`,
    });
  }
  const extMap: Record<ReportExportFormat, string> = {
    json: "json",
    markdown: "md",
    html: "html",
    pdf: "pdf",
    docx: "docx",
  };
  const blob = await resp.blob();
  const filename = `forensicnexus-report-${reportId.slice(0, 8)}.${extMap[format]}`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return {
    filename,
    manifestSha256: resp.headers.get("X-Report-Manifest-SHA256"),
    documentSha256: resp.headers.get("X-Report-Document-SHA256"),
  };
}

export async function computeFileSha256(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes)) return "—";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KiB", "MiB", "GiB", "TiB"];
  let val = bytes / 1024;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val.toFixed(val >= 100 ? 0 : 1)} ${units[idx]}`;
}
