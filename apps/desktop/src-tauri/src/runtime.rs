//! Managed backend runtime lifecycle controller & enterprise HTTPS probe state machine.

use crate::security::{stream_sha256_file, validate_enterprise_url};
use rand::RngCore;
use reqwest::blocking::Client;
use serde::{Deserialize, Serialize};
use std::net::TcpListener;
use std::path::Path;
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::thread;
use std::time::{Duration, Instant};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum RuntimeState {
    NotConfigured,
    Configured,
    Connecting,
    AuthenticationRequired,
    Authenticated,
    Starting,
    Ready,
    Degraded,
    Failed,
    Stopping,
    Stopped,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RuntimeSnapshot {
    pub state: RuntimeState,
    pub mode: String,
    pub endpoint: Option<String>,
    pub detail: String,
}

#[derive(Debug, Deserialize)]
struct ManifestFileEntry {
    path: String,
    size_bytes: u64,
    sha256: String,
}

#[derive(Debug, Deserialize)]
struct BackendManifest {
    binary_name: String,
    files: Vec<ManifestFileEntry>,
}

pub struct RuntimeManager {
    snapshot: Mutex<RuntimeSnapshot>,
    child: Mutex<Option<Child>>,
    ipc_token: Mutex<Option<String>>,
    lifecycle_lock: Mutex<()>,
}

impl RuntimeManager {
    pub fn new() -> Self {
        Self {
            snapshot: Mutex::new(RuntimeSnapshot {
                state: RuntimeState::NotConfigured,
                mode: "unconfigured".into(),
                endpoint: None,
                detail: "Select Mode A, B, or C to initialise ForensicNexus Desktop.".into(),
            }),
            child: Mutex::new(None),
            ipc_token: Mutex::new(None),
            lifecycle_lock: Mutex::new(()),
        }
    }

    pub fn snapshot(&self) -> RuntimeSnapshot {
        self.snapshot
            .lock()
            .map(|s| s.clone())
            .unwrap_or(RuntimeSnapshot {
                state: RuntimeState::Failed,
                mode: "unknown".into(),
                endpoint: None,
                detail: "Runtime state lock poisoned".into(),
            })
    }

    fn update(&self, mode: &str, endpoint: Option<String>, state: RuntimeState, detail: String) -> RuntimeSnapshot {
        if let Ok(mut s) = self.snapshot.lock() {
            s.mode = mode.to_string();
            s.endpoint = endpoint;
            s.state = state;
            s.detail = detail;
            return s.clone();
        }
        self.snapshot()
    }

    /// Real Mode A HTTPS/TLS enterprise server probe (/healthz & /readyz). Never reports READY from syntax alone.
    pub fn probe_enterprise_server(&self, raw_url: &str) -> Result<RuntimeSnapshot, String> {
        let clean = validate_enterprise_url(raw_url)?;
        self.update("remote_enterprise", Some(clean.clone()), RuntimeState::Connecting, "Validating HTTPS TLS and server health...".into());

        let client = Client::builder()
            .timeout(Duration::from_secs(8))
            .https_only(true)
            .build()
            .map_err(|e| format!("Failed to initialise TLS HTTP client: {e}"))?;

        let health_url = format!("{clean}/healthz");
        let h_resp = client.get(&health_url).send().map_err(|e| {
            let msg = format!("Enterprise server unreachable or TLS validation failed: {e}");
            self.update("remote_enterprise", Some(clean.clone()), RuntimeState::Failed, msg.clone());
            msg
        })?;
        if !h_resp.status().is_success() {
            let msg = format!("Enterprise /healthz returned HTTP {}", h_resp.status());
            self.update("remote_enterprise", Some(clean.clone()), RuntimeState::Failed, msg.clone());
            return Err(msg);
        }

        let ready_url = format!("{clean}/readyz");
        let r_ok = client
            .get(&ready_url)
            .send()
            .map(|r| r.status().is_success())
            .unwrap_or(false);

        if r_ok {
            Ok(self.update(
                "remote_enterprise",
                Some(clean),
                RuntimeState::AuthenticationRequired,
                "HTTPS TLS, /healthz, and /readyz verified. Proceed with OIDC sign-in.".into(),
            ))
        } else {
            Ok(self.update(
                "remote_enterprise",
                Some(clean),
                RuntimeState::Degraded,
                "Server /healthz responded over TLS, but /readyz reported degraded readiness.".into(),
            ))
        }
    }

    /// Verify every bundled file in backend-manifest.json before spawning the local Python sidecar.
    pub fn verify_backend_resources(manifest_path: &Path, dist_dir: &Path) -> Result<String, String> {
        let raw = std::fs::read_to_string(manifest_path)
            .map_err(|e| format!("Missing or unreadable backend-manifest.json: {e}"))?;
        let manifest: BackendManifest =
            serde_json::from_str(&raw).map_err(|e| format!("Malformed backend-manifest.json: {e}"))?;
        if manifest.files.is_empty() {
            return Err("Backend manifest contains zero verified resource entries".into());
        }
        for entry in &manifest.files {
            if entry.path.contains("..") || Path::new(&entry.path).is_absolute() {
                return Err(format!("Unsafe relative path in backend manifest: {}", entry.path));
            }
            let target = dist_dir.join(&entry.path);
            let (actual_sha, actual_size) = stream_sha256_file(&target)?;
            if actual_size != entry.size_bytes || actual_sha != entry.sha256.to_lowercase() {
                return Err(format!("Integrity mismatch on bundled runtime file: {}", entry.path));
            }
        }
        Ok(manifest.binary_name)
    }

    /// Start the verified local FastAPI workstation sidecar bound strictly to 127.0.0.1 with a CSPRNG IPC token.
    pub fn start_managed_backend(&self, manifest_path: &Path, dist_dir: &Path) -> Result<RuntimeSnapshot, String> {
        let _lifecycle_guard = self
            .lifecycle_lock
            .lock()
            .map_err(|_| "Runtime lifecycle lock poisoned".to_string())?;
        self.stop_managed_backend_inner();
        self.update("local_workstation", None, RuntimeState::Starting, "Verifying bundled runtime manifest...".into());

        let binary_name = Self::verify_backend_resources(manifest_path, dist_dir).inspect_err(|e| {
            self.update("local_workstation", None, RuntimeState::Failed, e.clone());
        })?;
        let exe_path = dist_dir.join(&binary_name);

        let listener = TcpListener::bind("127.0.0.1:0").map_err(|e| format!("Cannot bind loopback port: {e}"))?;
        let port = listener.local_addr().map_err(|e| format!("Cannot read port: {e}"))?.port();
        drop(listener);

        let mut token_bytes = [0u8; 32];
        rand::thread_rng().fill_bytes(&mut token_bytes);
        let ipc_token = hex::encode(token_bytes);

        let child = Command::new(&exe_path)
            .args(["--host", "127.0.0.1", "--port", &port.to_string()])
            .env("FORENSICNEXUS_DESKTOP_IPC_TOKEN", &ipc_token)
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|e| {
                let msg = format!("Failed to launch verified sidecar: {e}");
                self.update("local_workstation", None, RuntimeState::Failed, msg.clone());
                msg
            })?;

        if let Ok(mut guard) = self.child.lock() {
            *guard = Some(child);
        }
        if let Ok(mut tok_guard) = self.ipc_token.lock() {
            *tok_guard = Some(ipc_token);
        }

        let endpoint = format!("http://127.0.0.1:{port}");
        let health_url = format!("{endpoint}/healthz");
        let client = Client::builder().timeout(Duration::from_secs(2)).build().ok();
        let deadline = Instant::now() + Duration::from_secs(15);
        while Instant::now() < deadline {
            if let Some(ref c) = client {
                if c.get(&health_url).send().map(|r| r.status().is_success()).unwrap_or(false) {
                    return Ok(self.update(
                        "local_workstation",
                        Some(endpoint),
                        RuntimeState::Ready,
                        "Verified local workstation backend running on 127.0.0.1 (SQLite + LocalDevVault profile).".into(),
                    ));
                }
            }
            thread::sleep(Duration::from_millis(250));
        }

        self.stop_managed_backend_inner();
        let msg = "Local workstation backend failed readiness probe within 15s timeout".to_string();
        self.update("local_workstation", None, RuntimeState::Failed, msg.clone());
        Err(msg)
    }

    fn stop_managed_backend_inner(&self) -> RuntimeSnapshot {
        if let Ok(mut guard) = self.child.lock() {
            if let Some(mut proc) = guard.take() {
                let _ = proc.kill();
                let _ = proc.wait();
            }
        }
        if let Ok(mut tok_guard) = self.ipc_token.lock() {
            *tok_guard = None;
        }
        self.update("unconfigured", None, RuntimeState::Stopped, "Managed local backend stopped cleanly.".into())
    }

    /// Gracefully stop any managed local sidecar process without affecting unrelated user processes.
    pub fn stop_managed_backend(&self) -> RuntimeSnapshot {
        let _lifecycle_guard = self.lifecycle_lock.lock();
        self.stop_managed_backend_inner()
    }

    /// Strict endpoint allowlist preventing traversal, encoded traversal, query/SSRF injection, and arbitrary routes.
    pub fn is_allowed_desktop_api_path(path: &str) -> bool {
        let lower = path.to_ascii_lowercase();
        if path.contains("..")
            || path.contains('\\')
            || path.contains("://")
            || path.contains('@')
            || path.contains('?')
            || path.contains('#')
            || lower.contains("%2e")
            || lower.contains("%2f")
            || lower.contains("%5c")
            || lower.contains("%00")
            || path.chars().any(|c| c.is_whitespace() || c.is_control())
        {
            return false;
        }
        if matches!(path, "/healthz" | "/readyz" | "/api/v1/cases" | "/api/v1/methods") {
            return true;
        }
        let is_safe_id = |s: &str| {
            !s.is_empty()
                && s.len() <= 64
                && s.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
        };
        if let Some(rest) = path.strip_prefix("/api/v1/cases/") {
            let parts: Vec<&str> = rest.split('/').collect();
            return match parts.as_slice() {
                [case_id] => is_safe_id(case_id),
                [case_id, sub] => {
                    is_safe_id(case_id)
                        && matches!(
                            *sub,
                            "evidence" | "events" | "timeline" | "findings" | "audit" | "custody" | "runs" | "reports"
                        )
                }
                [case_id, "ai", "query"] => is_safe_id(case_id),
                [case_id, "evidence", ev_id] => is_safe_id(case_id) && is_safe_id(ev_id),
                [case_id, "evidence", ev_id, "custody"] => is_safe_id(case_id) && is_safe_id(ev_id),
                [case_id, "evidence", ev_id, "finalize"] => is_safe_id(case_id) && is_safe_id(ev_id),
                [case_id, "runs", run_id] => is_safe_id(case_id) && is_safe_id(run_id),
                _ => false,
            };
        }
        false
    }

    /// Execute a strictly allowlisted API request against the active local or enterprise backend.
    /// Enforces no redirects, 64 KiB request limit, 2 MiB response limit, and keeps X-Desktop-IPC-Token in Rust.
    pub fn proxy_api_request(
        &self,
        method: &str,
        path: &str,
        body_json: Option<&str>,
    ) -> Result<serde_json::Value, String> {
        const MAX_REQUEST_BYTES: usize = 65_536;
        const MAX_RESPONSE_BYTES: usize = 2_097_152;

        if !Self::is_allowed_desktop_api_path(path) {
            return Err(format!("Disallowed desktop API path: {path}"));
        }
        if let Some(payload) = body_json {
            if payload.len() > MAX_REQUEST_BYTES {
                return Err(format!("Request body exceeds 64 KiB limit ({} bytes)", payload.len()));
            }
        }
        let snap = self.snapshot();
        let endpoint = snap
            .endpoint
            .ok_or_else(|| "No active backend endpoint configured. Start Local Workstation or connect to an Enterprise server.".to_string())?;
        let url = format!("{endpoint}{path}");
        let client = Client::builder()
            .timeout(Duration::from_secs(10))
            .redirect(reqwest::redirect::Policy::none())
            .build()
            .map_err(|e| format!("HTTP client error: {e}"))?;

        let mut req = match method.to_uppercase().as_str() {
            "GET" => client.get(&url),
            "POST" => {
                let post_allowed = path == "/api/v1/cases"
                    || path.ends_with("/evidence")
                    || path.ends_with("/finalize")
                    || path.ends_with("/runs")
                    || path.ends_with("/findings")
                    || path.ends_with("/reports")
                    || path.ends_with("/ai/query");
                if !post_allowed {
                    return Err(format!("POST not permitted on desktop proxy path: {path}"));
                }
                let b = client.post(&url).header("Content-Type", "application/json");
                if let Some(payload) = body_json {
                    b.body(payload.to_string())
                } else {
                    b.body("{}")
                }
            }
            other => return Err(format!("Unsupported HTTP method for desktop proxy: {other}")),
        };

        req = req.header("Origin", "http://tauri.localhost");
        if snap.mode == "local_workstation" {
            if let Ok(tok_guard) = self.ipc_token.lock() {
                if let Some(ref token) = *tok_guard {
                    req = req.header("X-Desktop-IPC-Token", token);
                }
            }
        }

        let resp = req.send().map_err(|e| format!("Backend request failed: {e}"))?;
        if resp.status().is_redirection() {
            return Err("Rejected unexpected HTTP redirect from backend endpoint".to_string());
        }
        let status = resp.status().as_u16();
        let ok = resp.status().is_success();
        let bytes = resp.bytes().map_err(|e| format!("Failed reading response body: {e}"))?;
        if bytes.len() > MAX_RESPONSE_BYTES {
            return Err(format!("Backend response exceeds 2 MiB limit ({} bytes)", bytes.len()));
        }
        let text = String::from_utf8_lossy(&bytes);
        let parsed: serde_json::Value = serde_json::from_str(&text)
            .unwrap_or_else(|_| serde_json::json!({ "raw": text.to_string() }));

        Ok(serde_json::json!({
            "status": status,
            "ok": ok,
            "body": parsed,
        }))
    }
}
