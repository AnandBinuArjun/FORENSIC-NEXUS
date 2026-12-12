// Strict CSP-safe ForensicNexus Desktop Investigation Workstation controller.
// Uses official @tauri-apps/api/core invoke(), textContent and safe DOM node APIs only,
// and delegates authenticated loopback/enterprise HTTP requests to Rust RuntimeManager so IPC tokens never touch JS.
import { invoke } from "@tauri-apps/api/core";

interface RuntimeSnapshot {
  state: string;
  mode: string;
  endpoint: string | null;
  detail: string;
}

interface FileHashResult {
  canonical_path: string;
  sha256: string;
  size_bytes: number;
}

interface ProxyApiResponse {
  status: number;
  ok: boolean;
  body: unknown;
}

interface CaseRecord {
  id: string;
  title?: string;
  name?: string;
  status?: string;
}

const VIEW_TITLES: Record<string, string> = {
  setup: "Deployment & Operating Modes",
  command: "NEXUS Command Centre",
  cases: "Case Explorer & Creation",
  evidence: "Evidence Vault & Evidence DNA",
  timeline: "Temporal Intelligence (UTC Timeline)",
  findings: "Findings Studio & Entities",
  custody: "Cryptographic Chain-of-Custody Ledger",
  reports: "Signed Report Studio",
  studios: "Forensic Studios & Engine Registry",
  copilot: "Nexus Copilot (Local-First Read-Only)",
  diagnostics: "System Health & Sanitised Diagnostics",
};

let activeCaseId: string | null = null;
let lastHashedEvidence: FileHashResult | null = null;

const badge = document.getElementById("runtime-badge") as HTMLSpanElement;
const viewTitle = document.getElementById("view-title") as HTMLSpanElement;
const activeCasePill = document.getElementById("active-case-pill") as HTMLDivElement;

const kpiState = document.getElementById("kpi-state") as HTMLElement;
const kpiMode = document.getElementById("kpi-mode") as HTMLElement;
const kpiCases = document.getElementById("kpi-cases") as HTMLElement;

const diagBox = document.getElementById("diagnostics-output") as HTMLPreElement;
const hashBox = document.getElementById("hash-output") as HTMLPreElement;
const dnaCard = document.getElementById("evidence-dna-card") as HTMLDivElement;
const caseEvidenceTable = document.getElementById("case-evidence-table") as HTMLDivElement;
const commandBox = document.getElementById("command-output") as HTMLPreElement;
const timelineTable = document.getElementById("timeline-table") as HTMLDivElement;
const findingsTable = document.getElementById("findings-table") as HTMLDivElement;
const custodyTable = document.getElementById("custody-table") as HTMLDivElement;
const reportsTable = document.getElementById("reports-table") as HTMLDivElement;
const enginesTable = document.getElementById("engines-table") as HTMLDivElement;

const urlInput = document.getElementById("enterprise-url") as HTMLInputElement;
const enterpriseFeedback = document.getElementById("enterprise-feedback") as HTMLParagraphElement;
const localFeedback = document.getElementById("local-feedback") as HTMLParagraphElement;
const labFeedback = document.getElementById("lab-feedback") as HTMLParagraphElement;
const casesFeedback = document.getElementById("cases-feedback") as HTMLParagraphElement;
const evidenceFeedback = document.getElementById("evidence-feedback") as HTMLParagraphElement;
const findingsFeedback = document.getElementById("findings-feedback") as HTMLParagraphElement;
const reportsFeedback = document.getElementById("reports-feedback") as HTMLParagraphElement;
const studiosFeedback = document.getElementById("studios-feedback") as HTMLParagraphElement;
const casesList = document.getElementById("cases-list") as HTMLDivElement;

const newCaseTitle = document.getElementById("new-case-title") as HTMLInputElement;
const newCaseDesc = document.getElementById("new-case-desc") as HTMLInputElement;
const newFindingTitle = document.getElementById("new-finding-title") as HTMLInputElement;
const newFindingSeverity = document.getElementById("new-finding-severity") as HTMLSelectElement;
const reportFormatSelect = document.getElementById("report-format") as HTMLSelectElement;
const runMethodInput = document.getElementById("run-method-id") as HTMLInputElement;

const cmdPalette = document.getElementById("cmd-palette") as HTMLDivElement;
const cmdInput = document.getElementById("cmd-input") as HTMLInputElement;
const cmdResults = document.getElementById("cmd-results") as HTMLDivElement;

function switchView(viewId: string): void {
  if (!VIEW_TITLES[viewId]) return;
  document.querySelectorAll(".view-section").forEach((el) => {
    el.classList.toggle("active", el.id === `view-${viewId}`);
  });
  document.querySelectorAll(".nav-item").forEach((el) => {
    el.classList.toggle("active", (el as HTMLElement).dataset.view === viewId);
  });
  viewTitle.textContent = VIEW_TITLES[viewId];
}

function updateBadge(state: string, mode?: string): void {
  badge.textContent = state;
  badge.className =
    state === "READY" || state === "AUTHENTICATED" ? "badge badge-ready" : "badge badge-pending";
  kpiState.textContent = state;
  if (mode) kpiMode.textContent = mode;
}

function setActiveCase(caseId: string, label: string): void {
  activeCaseId = caseId;
  activeCasePill.textContent = `Active Case: ${label} (${caseId.slice(0, 8)})`;
}

async function apiProxy(method: "GET" | "POST", path: string, body?: Record<string, unknown>): Promise<ProxyApiResponse> {
  return invoke<ProxyApiResponse>("desktop_api_request", {
    method,
    path,
    bodyJson: body ? JSON.stringify(body) : null,
  });
}

async function refreshDiagnostics(): Promise<void> {
  try {
    const [status, diag] = await Promise.all([
      invoke<RuntimeSnapshot>("get_runtime_status"),
      invoke<Record<string, unknown>>("get_sanitised_diagnostics"),
    ]);
    updateBadge(status.state, status.mode);
    diagBox.textContent = JSON.stringify({ runtime: status, diagnostics: diag }, null, 2);
  } catch (err) {
    diagBox.textContent = `Diagnostics unavailable (native Tauri runtime required): ${String(err)}`;
  }
}

function renderCases(items: CaseRecord[]): void {
  casesList.replaceChildren();
  kpiCases.textContent = String(items.length);
  if (items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "subtitle";
    empty.textContent = "No cases returned from active backend. Create a case above to begin.";
    casesList.appendChild(empty);
    return;
  }
  for (const item of items) {
    const row = document.createElement("div");
    row.className = "case-row";

    const info = document.createElement("div");
    const strong = document.createElement("strong");
    const label = item.title || item.name || item.id;
    strong.textContent = label;
    const meta = document.createElement("div");
    meta.className = "brand-sub";
    meta.textContent = `ID: ${item.id} · Status: ${item.status || "open"}`;
    info.append(strong, meta);

    const selectBtn = document.createElement("button");
    selectBtn.type = "button";
    selectBtn.className = "btn btn-secondary btn-sm";
    selectBtn.textContent = "Select Case";
    selectBtn.addEventListener("click", () => {
      setActiveCase(item.id, label);
      casesFeedback.textContent = `Selected active case: ${label}`;
    });

    row.append(info, selectBtn);
    casesList.appendChild(row);
  }
}

async function loadCases(): Promise<void> {
  casesFeedback.textContent = "Loading cases from active backend...";
  try {
    const res = await apiProxy("GET", "/api/v1/cases");
    if (!res.ok) {
      casesFeedback.textContent = `HTTP ${res.status}: ${JSON.stringify(res.body)}`;
      return;
    }
    const payload = res.body as { items?: CaseRecord[]; cases?: CaseRecord[] } | CaseRecord[];
    const list = Array.isArray(payload) ? payload : payload.items ?? payload.cases ?? [];
    renderCases(list);
    casesFeedback.textContent = `Loaded ${list.length} case(s) from active backend.`;
  } catch (err) {
    casesFeedback.textContent = `Case load error: ${String(err)}`;
  }
}

function renderStructuredTable(
  container: HTMLDivElement,
  columns: Array<{ label: string; key: string }>,
  rows: Array<Record<string, unknown>>,
  emptyMessage: string
): void {
  container.replaceChildren();
  if (rows.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = emptyMessage;
    container.appendChild(empty);
    return;
  }
  const table = document.createElement("table");
  table.className = "data-table";
  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  for (const col of columns) {
    const th = document.createElement("th");
    th.textContent = col.label;
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);
  const tbody = document.createElement("tbody");
  for (const row of rows) {
    const tr = document.createElement("tr");
    for (const col of columns) {
      const td = document.createElement("td");
      const raw = row[col.key];
      td.textContent = raw === null || raw === undefined ? "—" : typeof raw === "object" ? JSON.stringify(raw) : String(raw);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  table.append(thead, tbody);
  container.appendChild(table);
}

function extractRecords(body: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(body)) return body as Array<Record<string, unknown>>;
  if (body && typeof body === "object") {
    const obj = body as Record<string, unknown>;
    for (const key of ["items", "events", "findings", "evidence", "custody", "reports", "entries"]) {
      if (Array.isArray(obj[key])) return obj[key] as Array<Record<string, unknown>>;
    }
  }
  return [];
}

async function loadCaseTable(
  subpath: string,
  container: HTMLDivElement,
  columns: Array<{ label: string; key: string }>
): Promise<void> {
  if (!activeCaseId) {
    renderStructuredTable(container, columns, [], "No active case selected. Choose a case in Case Explorer first.");
    return;
  }
  renderStructuredTable(container, columns, [], `Querying /api/v1/cases/${activeCaseId}/${subpath}...`);
  try {
    const res = await apiProxy("GET", `/api/v1/cases/${encodeURIComponent(activeCaseId)}/${subpath}`);
    if (!res.ok) {
      renderStructuredTable(container, columns, [], `HTTP ${res.status}: ${JSON.stringify(res.body)}`);
      return;
    }
    const rows = extractRecords(res.body);
    renderStructuredTable(container, columns, rows, `No ${subpath} records found for this case.`);
  } catch (err) {
    renderStructuredTable(container, columns, [], `Query error: ${String(err)}`);
  }
}

// Sidebar navigation
document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    const targetView = (btn as HTMLElement).dataset.view;
    if (targetView) switchView(targetView);
  });
});

// High-Contrast toggle
(document.getElementById("btn-theme-toggle") as HTMLButtonElement).addEventListener("click", () => {
  const html = document.documentElement;
  const next = html.getAttribute("data-theme") === "high-contrast" ? "carbon-dark" : "high-contrast";
  html.setAttribute("data-theme", next);
});

// Mode A / B / C controls
(document.getElementById("btn-connect-enterprise") as HTMLButtonElement).addEventListener("click", async () => {
  const raw = urlInput.value.trim();
  enterpriseFeedback.textContent = "Probing HTTPS server (/healthz & /readyz)...";
  updateBadge("CONNECTING", "enterprise_remote");
  try {
    const snap = await invoke<RuntimeSnapshot>("configure_enterprise_mode", { url: raw });
    updateBadge(snap.state, snap.mode);
    enterpriseFeedback.textContent = `${snap.state}: ${snap.detail}`;
    await refreshDiagnostics();
  } catch (err) {
    updateBadge("FAILED");
    enterpriseFeedback.textContent = `Connection failed: ${String(err)}`;
  }
});

(document.getElementById("btn-start-local") as HTMLButtonElement).addEventListener("click", async () => {
  localFeedback.textContent = "Verifying sidecar SHA-256 manifest and starting loopback backend...";
  updateBadge("STARTING", "local_workstation");
  try {
    const snap = await invoke<RuntimeSnapshot>("start_local_workstation");
    updateBadge(snap.state, snap.mode);
    localFeedback.textContent = `${snap.state}: ${snap.detail}`;
    await refreshDiagnostics();
  } catch (err) {
    updateBadge("FAILED");
    localFeedback.textContent = `Startup failed: ${String(err)}`;
  }
});

(document.getElementById("btn-stop-local") as HTMLButtonElement).addEventListener("click", async () => {
  try {
    const snap = await invoke<RuntimeSnapshot>("stop_local_workstation");
    updateBadge(snap.state, snap.mode);
    localFeedback.textContent = snap.detail;
    await refreshDiagnostics();
  } catch (err) {
    localFeedback.textContent = `Stop error: ${String(err)}`;
  }
});

(document.getElementById("btn-check-lab") as HTMLButtonElement).addEventListener("click", async () => {
  labFeedback.textContent = "Detecting Docker Engine & Docker Compose prerequisites...";
  try {
    const res = await invoke<Record<string, unknown>>("check_lab_prerequisites");
    labFeedback.textContent = JSON.stringify(res);
  } catch (err) {
    labFeedback.textContent = `Prerequisite check error: ${String(err)}`;
  }
});

// Investigation workspace actions
(document.getElementById("btn-refresh-command") as HTMLButtonElement).addEventListener("click", async () => {
  try {
    const [status, ready] = await Promise.all([
      invoke<RuntimeSnapshot>("get_runtime_status"),
      apiProxy("GET", "/readyz").catch((e) => ({ ok: false, status: 0, body: String(e) })),
    ]);
    updateBadge(status.state, status.mode);
    commandBox.textContent = JSON.stringify({ runtime: status, readiness: ready }, null, 2);
    if (status.state === "READY" || status.state === "AUTHENTICATED") {
      await loadCases();
    }
  } catch (err) {
    commandBox.textContent = `Sync error: ${String(err)}`;
  }
});

(document.getElementById("btn-load-cases") as HTMLButtonElement).addEventListener("click", () => {
  void loadCases();
});

(document.getElementById("btn-create-case") as HTMLButtonElement).addEventListener("click", async () => {
  const title = newCaseTitle.value.trim();
  if (!title) {
    casesFeedback.textContent = "Enter a case title first.";
    return;
  }
  casesFeedback.textContent = "Creating case via POST /api/v1/cases...";
  try {
    const res = await apiProxy("POST", "/api/v1/cases", {
      title,
      description: newCaseDesc.value.trim() || "Created from ForensicNexus Desktop Workstation",
    });
    if (!res.ok) {
      casesFeedback.textContent = `HTTP ${res.status}: ${JSON.stringify(res.body)}`;
      return;
    }
    newCaseTitle.value = "";
    newCaseDesc.value = "";
    await loadCases();
  } catch (err) {
    casesFeedback.textContent = `Create case error: ${String(err)}`;
  }
});

(document.getElementById("btn-hash-evidence") as HTMLButtonElement).addEventListener("click", async () => {
  try {
    hashBox.textContent = "Awaiting OS file selection & streaming SHA-256 calculation...";
    const res = await invoke<FileHashResult | null>("select_and_hash_evidence");
    if (!res) {
      hashBox.textContent = "Selection cancelled.";
      return;
    }
    lastHashedEvidence = res;
    const dnaSegments = res.sha256.match(/.{1,8}/g)?.slice(0, 4).join("-") ?? res.sha256;
    dnaCard.textContent = `EVIDENCE DNA [${dnaSegments}] · ${res.size_bytes} bytes · SHA-256: ${res.sha256}`;
    hashBox.textContent = JSON.stringify(res, null, 2);
    evidenceFeedback.textContent = "File hashed locally (read-only). Click Register Hashed Evidence to Case to create custody metadata.";
  } catch (err) {
    hashBox.textContent = `Evidence hashing rejected: ${String(err)}`;
  }
});

(document.getElementById("btn-register-evidence") as HTMLButtonElement).addEventListener("click", async () => {
  if (!activeCaseId) {
    evidenceFeedback.textContent = "Select an active case in Case Explorer before registering evidence.";
    return;
  }
  if (!lastHashedEvidence) {
    evidenceFeedback.textContent = "Hash a local file via the OS dialog first.";
    return;
  }
  const filename = lastHashedEvidence.canonical_path.split(/[\\/]/).pop() || "evidence.bin";
  evidenceFeedback.textContent = `Registering ${filename} via POST /api/v1/cases/${activeCaseId}/evidence...`;
  try {
    const res = await apiProxy("POST", `/api/v1/cases/${encodeURIComponent(activeCaseId)}/evidence`, {
      filename,
      size_bytes: lastHashedEvidence.size_bytes,
      sha256_expected: lastHashedEvidence.sha256,
      source: "desktop-local-dialog",
    });
    evidenceFeedback.textContent = res.ok
      ? `Registered evidence metadata (HTTP ${res.status}): ${JSON.stringify(res.body)}`
      : `HTTP ${res.status}: ${JSON.stringify(res.body)}`;
    if (res.ok) {
      await loadCaseTable("evidence", caseEvidenceTable, [
        { label: "Filename", key: "filename" },
        { label: "Size (Bytes)", key: "size_bytes" },
        { label: "SHA-256", key: "sha256" },
        { label: "Status", key: "status" },
      ]);
    }
  } catch (err) {
    evidenceFeedback.textContent = `Evidence registration error: ${String(err)}`;
  }
});

(document.getElementById("btn-load-evidence") as HTMLButtonElement).addEventListener("click", () => {
  void loadCaseTable("evidence", caseEvidenceTable, [
    { label: "Filename", key: "filename" },
    { label: "Size (Bytes)", key: "size_bytes" },
    { label: "SHA-256", key: "sha256" },
    { label: "Status", key: "status" },
  ]);
});
(document.getElementById("btn-load-timeline") as HTMLButtonElement).addEventListener("click", () => {
  void loadCaseTable("events", timelineTable, [
    { label: "Timestamp (UTC)", key: "timestamp" },
    { label: "Event Type", key: "event_type" },
    { label: "Source", key: "source" },
    { label: "Summary", key: "summary" },
  ]);
});
(document.getElementById("btn-load-findings") as HTMLButtonElement).addEventListener("click", () => {
  void loadCaseTable("findings", findingsTable, [
    { label: "Title", key: "title" },
    { label: "Severity", key: "severity" },
    { label: "Review State", key: "status" },
    { label: "Evidence ID", key: "evidence_id" },
  ]);
});
(document.getElementById("btn-create-finding") as HTMLButtonElement).addEventListener("click", async () => {
  if (!activeCaseId) {
    findingsFeedback.textContent = "Select an active case in Case Explorer first.";
    return;
  }
  const title = newFindingTitle.value.trim();
  if (!title) {
    findingsFeedback.textContent = "Enter a finding title first.";
    return;
  }
  findingsFeedback.textContent = `Submitting finding via POST /api/v1/cases/${activeCaseId}/findings...`;
  try {
    const res = await apiProxy("POST", `/api/v1/cases/${encodeURIComponent(activeCaseId)}/findings`, {
      title,
      severity: newFindingSeverity.value,
      summary: title,
    });
    findingsFeedback.textContent = res.ok
      ? `Finding recorded (HTTP ${res.status}).`
      : `HTTP ${res.status}: ${JSON.stringify(res.body)}`;
    if (res.ok) {
      newFindingTitle.value = "";
      await loadCaseTable("findings", findingsTable, [
        { label: "Title", key: "title" },
        { label: "Severity", key: "severity" },
        { label: "Review State", key: "status" },
        { label: "Evidence ID", key: "evidence_id" },
      ]);
    }
  } catch (err) {
    findingsFeedback.textContent = `Create finding error: ${String(err)}`;
  }
});
(document.getElementById("btn-load-custody") as HTMLButtonElement).addEventListener("click", () => {
  void loadCaseTable("audit", custodyTable, [
    { label: "UTC Time", key: "timestamp" },
    { label: "Action", key: "action" },
    { label: "Actor", key: "actor" },
    { label: "Event Hash", key: "event_hash" },
  ]);
});
(document.getElementById("btn-load-reports") as HTMLButtonElement).addEventListener("click", () => {
  void loadCaseTable("reports", reportsTable, [
    { label: "Report ID", key: "id" },
    { label: "Format", key: "format" },
    { label: "Status", key: "status" },
    { label: "SHA-256", key: "sha256" },
  ]);
});
(document.getElementById("btn-generate-report") as HTMLButtonElement).addEventListener("click", async () => {
  if (!activeCaseId) {
    reportsFeedback.textContent = "Select an active case in Case Explorer first.";
    return;
  }
  const fmt = reportFormatSelect.value;
  reportsFeedback.textContent = `Generating signed ${fmt.toUpperCase()} report via POST /api/v1/cases/${activeCaseId}/reports...`;
  try {
    const res = await apiProxy("POST", `/api/v1/cases/${encodeURIComponent(activeCaseId)}/reports`, {
      format: fmt,
    });
    reportsFeedback.textContent = res.ok
      ? `Signed report generated (HTTP ${res.status}): ${JSON.stringify(res.body)}`
      : `HTTP ${res.status}: ${JSON.stringify(res.body)}`;
  } catch (err) {
    reportsFeedback.textContent = `Report generation error: ${String(err)}`;
  }
});
(document.getElementById("btn-launch-run") as HTMLButtonElement).addEventListener("click", async () => {
  if (!activeCaseId) {
    studiosFeedback.textContent = "Select an active case in Case Explorer first.";
    return;
  }
  const methodId = runMethodInput.value.trim();
  if (!methodId) {
    studiosFeedback.textContent = "Enter a supported forensic method ID first.";
    return;
  }
  studiosFeedback.textContent = `Starting analysis run (${methodId}) via POST /api/v1/cases/${activeCaseId}/runs...`;
  try {
    const res = await apiProxy("POST", `/api/v1/cases/${encodeURIComponent(activeCaseId)}/runs`, {
      method_id: methodId,
    });
    studiosFeedback.textContent = res.ok
      ? `Analysis run queued (HTTP ${res.status}): ${JSON.stringify(res.body)}`
      : `HTTP ${res.status}: ${JSON.stringify(res.body)}`;
  } catch (err) {
    studiosFeedback.textContent = `Analysis run error: ${String(err)}`;
  }
});

(document.getElementById("btn-load-engines") as HTMLButtonElement).addEventListener("click", async () => {
  const cols = [
    { label: "Engine", key: "name" },
    { label: "Available", key: "available" },
    { label: "Status", key: "status" },
    { label: "Version / Path", key: "version" },
  ];
  try {
    const engines = await invoke<Array<Record<string, unknown>>>("detect_engines");
    renderStructuredTable(enginesTable, cols, engines, "No local forensic engines reported.");
  } catch (err) {
    renderStructuredTable(enginesTable, cols, [], `Engine detection unavailable: ${String(err)}`);
  }
});

(document.getElementById("btn-refresh-diag") as HTMLButtonElement).addEventListener("click", () => {
  void refreshDiagnostics();
});

// Ctrl+K Command Palette
function renderPalette(query: string): void {
  cmdResults.replaceChildren();
  const q = query.trim().toLowerCase();
  for (const [id, title] of Object.entries(VIEW_TITLES)) {
    if (q && !id.includes(q) && !title.toLowerCase().includes(q)) continue;
    const item = document.createElement("button");
    item.type = "button";
    item.className = "nav-item";
    item.textContent = title;
    item.addEventListener("click", () => {
      switchView(id);
      cmdPalette.hidden = true;
    });
    cmdResults.appendChild(item);
  }
}

document.addEventListener("keydown", (e: KeyboardEvent) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    cmdPalette.hidden = !cmdPalette.hidden;
    if (!cmdPalette.hidden) {
      cmdInput.value = "";
      renderPalette("");
      cmdInput.focus();
    }
  } else if (e.key === "Escape" && !cmdPalette.hidden) {
    cmdPalette.hidden = true;
  }
});

cmdInput.addEventListener("input", () => renderPalette(cmdInput.value));
cmdPalette.addEventListener("click", (e) => {
  if (e.target === cmdPalette) cmdPalette.hidden = true;
});

void refreshDiagnostics();
