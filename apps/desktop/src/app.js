"use strict";

// Strict CSP-safe Desktop Control UI controller (textContent only; OS keyring for secrets).
(function initDesktopShell() {
  const badge = document.getElementById("runtime-badge");
  const diagBox = document.getElementById("diagnostics-output");
  const urlInput = document.getElementById("enterprise-url");
  const feedback = document.getElementById("enterprise-feedback");
  const btnConnect = document.getElementById("btn-connect-enterprise");
  const btnRefresh = document.getElementById("btn-refresh-diag");

  const tauriInvoke = window.__TAURI__ && window.__TAURI__.core ? window.__TAURI__.core.invoke : null;

  async function refreshDiagnostics() {
    if (!tauriInvoke) {
      diagBox.textContent = JSON.stringify(
        {
          notice: "Running outside Tauri native runtime (static browser preview).",
          cloud_ai_enabled: false,
          security_note: "Native IPC, OS credential manager, and sidecar lifecycle require the compiled Tauri 2 binary."
        },
        null,
        2
      );
      return;
    }
    try {
      const [status, diag] = await Promise.all([
        tauriInvoke("get_runtime_status"),
        tauriInvoke("get_sanitised_diagnostics")
      ]);
      badge.textContent = status.state || "UNKNOWN";
      badge.className = status.state === "READY" ? "badge badge-ready" : "badge badge-pending";
      diagBox.textContent = JSON.stringify({ runtime: status, diagnostics: diag }, null, 2);
    } catch (err) {
      diagBox.textContent = "Diagnostics error: " + String(err);
    }
  }

  btnConnect.addEventListener("click", async () => {
    const raw = (urlInput.value || "").trim();
    if (!raw.startsWith("https://")) {
      feedback.textContent = "Rejected: Enterprise Mode A requires a valid https:// URL.";
      return;
    }
    if (!tauriInvoke) {
      feedback.textContent = "Validated HTTPS URL format (native connection requires compiled Tauri 2 runtime).";
      return;
    }
    try {
      const snap = await tauriInvoke("configure_enterprise_mode", { url: raw });
      badge.textContent = snap.state;
      badge.className = "badge badge-ready";
      feedback.textContent = snap.detail;
      await refreshDiagnostics();
    } catch (err) {
      feedback.textContent = "Configuration rejected: " + String(err);
    }
  });

  btnRefresh.addEventListener("click", refreshDiagnostics);
  refreshDiagnostics();
})();
