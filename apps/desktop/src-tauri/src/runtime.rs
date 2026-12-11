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
        self.stop_managed_backend();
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

        self.stop_managed_backend();
        let msg = "Local workstation backend failed readiness probe within 15s timeout".to_string();
        self.update("local_workstation", None, RuntimeState::Failed, msg.clone());
        Err(msg)
    }

    /// Gracefully stop any managed local sidecar process without affecting unrelated user processes.
    pub fn stop_managed_backend(&self) -> RuntimeSnapshot {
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

    /// Execute an allowlisted API request against the active local or enterprise backend.
    /// The per-launch 256-bit X-Desktop-IPC-Token never leaves Rust memory.
    pub fn proxy_api_request(
        &self,
        method: &str,
        path: &str,
        body_json: Option<&str>,
    ) -> Result<serde_json::Value, String> {
        let allowed_prefix = path.starts_with("/api/v1/") || path == "/healthz" || path == "/readyz";
        if !allowed_prefix
            || path.contains("..")
            || path.contains('\\')
            || path.contains("://")
            || path.chars().any(|c| c.is_whitespace())
        {
            return Err(format!("Disallowed API path: {path}"));
        }
        let snap = self.snapshot();
        let endpoint = snap
            .endpoint
            .ok_or_else(|| "No active backend endpoint configured. Start Local Workstation or connect to an Enterprise server.".to_string())?;
        let url = format!("{endpoint}{path}");
        let client = Client::builder()
            .timeout(Duration::from_secs(10))
            .build()
            .map_err(|e| format!("HTTP client error: {e}"))?;

        let mut req = match method.to_uppercase().as_str() {
            "GET" => client.get(&url),
            "POST" => {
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
        let status = resp.status().as_u16();
        let ok = resp.status().is_success();
        let text = resp.text().unwrap_or_default();
        let parsed: serde_json::Value = serde_json::from_str(&text)
            .unwrap_or_else(|_| serde_json::json!({ "raw": text }));

        Ok(serde_json::json!({
            "status": status,
            "ok": ok,
            "body": parsed,
        }))
    }
}
