// Strict CSP-safe Desktop Control UI controller (uses official @tauri-apps/api, textContent only, OS keyring).
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";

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

const badge = document.getElementById("runtime-badge") as HTMLSpanElement;
const diagBox = document.getElementById("diagnostics-output") as HTMLPreElement;
const hashBox = document.getElementById("hash-output") as HTMLPreElement;
const urlInput = document.getElementById("enterprise-url") as HTMLInputElement;
const enterpriseFeedback = document.getElementById("enterprise-feedback") as HTMLParagraphElement;
const localFeedback = document.getElementById("local-feedback") as HTMLParagraphElement;
const labFeedback = document.getElementById("lab-feedback") as HTMLParagraphElement;

const btnConnect = document.getElementById("btn-connect-enterprise") as HTMLButtonElement;
const btnStartLocal = document.getElementById("btn-start-local") as HTMLButtonElement;
const btnStopLocal = document.getElementById("btn-stop-local") as HTMLButtonElement;
const btnCheckLab = document.getElementById("btn-check-lab") as HTMLButtonElement;
const btnHashEvidence = document.getElementById("btn-hash-evidence") as HTMLButtonElement;
const btnRefresh = document.getElementById("btn-refresh-diag") as HTMLButtonElement;

function updateBadge(state: string): void {
  badge.textContent = state;
  badge.className =
    state === "READY" || state === "AUTHENTICATED"
      ? "badge badge-ready"
      : "badge badge-pending";
}

async function refreshDiagnostics(): Promise<void> {
  try {
    const [status, diag] = await Promise.all([
      invoke<RuntimeSnapshot>("get_runtime_status"),
      invoke<Record<string, unknown>>("get_sanitised_diagnostics"),
    ]);
    updateBadge(status.state);
    diagBox.textContent = JSON.stringify({ runtime: status, diagnostics: diag }, null, 2);
  } catch (err) {
    diagBox.textContent = `Diagnostics unavailable (native Tauri runtime required): ${String(err)}`;
  }
}

btnConnect.addEventListener("click", async () => {
  const raw = urlInput.value.trim();
  enterpriseFeedback.textContent = "Probing HTTPS server (/healthz & /readyz)...";
  updateBadge("CONNECTING");
  try {
    const snap = await invoke<RuntimeSnapshot>("configure_enterprise_mode", { url: raw });
    updateBadge(snap.state);
    enterpriseFeedback.textContent = `${snap.state}: ${snap.detail}`;
    await refreshDiagnostics();
  } catch (err) {
    updateBadge("FAILED");
    enterpriseFeedback.textContent = `Connection failed: ${String(err)}`;
  }
});

btnStartLocal.addEventListener("click", async () => {
  localFeedback.textContent = "Verifying sidecar SHA-256 manifest and starting loopback backend...";
  updateBadge("STARTING");
  try {
    const snap = await invoke<RuntimeSnapshot>("start_local_workstation");
    updateBadge(snap.state);
    localFeedback.textContent = `${snap.state}: ${snap.detail}`;
    await refreshDiagnostics();
  } catch (err) {
    updateBadge("FAILED");
    localFeedback.textContent = `Startup failed: ${String(err)}`;
  }
});

btnStopLocal.addEventListener("click", async () => {
  try {
    const snap = await invoke<RuntimeSnapshot>("stop_local_workstation");
    updateBadge(snap.state);
    localFeedback.textContent = snap.detail;
    await refreshDiagnostics();
  } catch (err) {
    localFeedback.textContent = `Stop error: ${String(err)}`;
  }
});

btnCheckLab.addEventListener("click", async () => {
  labFeedback.textContent = "Detecting Docker Engine & Docker Compose prerequisites...";
  try {
    const res = await invoke<Record<string, unknown>>("check_lab_prerequisites");
    labFeedback.textContent = JSON.stringify(res);
  } catch (err) {
    labFeedback.textContent = `Prerequisite check error: ${String(err)}`;
  }
});

btnHashEvidence.addEventListener("click", async () => {
  try {
    const selected = await open({ multiple: false, directory: false, title: "Select Evidence File (Read-Only)" });
    if (!selected || Array.isArray(selected)) {
      return;
    }
    hashBox.textContent = "Streaming SHA-256 calculation in progress...";
    const res = await invoke<FileHashResult>("compute_evidence_sha256", { path: selected });
    hashBox.textContent = JSON.stringify(res, null, 2);
  } catch (err) {
    hashBox.textContent = `Evidence hashing rejected: ${String(err)}`;
  }
});

btnRefresh.addEventListener("click", () => {
  void refreshDiagnostics();
});

void refreshDiagnostics();
