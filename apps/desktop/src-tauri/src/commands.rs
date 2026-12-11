//! Allowlisted Tauri IPC commands for ForensicNexus Desktop.

use crate::diagnostics::{collect_sanitised_diagnostics, detect_forensic_engines, EngineInventoryItem, SanitisedDiagnostics};
use crate::runtime::{RuntimeManager, RuntimeSnapshot};
use crate::security::{store_os_credential, stream_sha256_file, validate_evidence_file_path};
use serde::Serialize;
use std::process::Command;
use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::DialogExt;

#[derive(Debug, Serialize)]
pub struct FileHashResult {
    pub canonical_path: String,
    pub sha256: String,
    pub size_bytes: u64,
}

#[derive(Debug, Serialize)]
pub struct LabPrerequisites {
    pub docker_installed: bool,
    pub compose_available: bool,
    pub note: &'static str,
}

#[tauri::command]
pub fn get_runtime_status(runtime: State<'_, RuntimeManager>) -> RuntimeSnapshot {
    runtime.snapshot()
}

#[tauri::command]
pub async fn configure_enterprise_mode(url: String, runtime: State<'_, RuntimeManager>) -> Result<RuntimeSnapshot, String> {
    runtime.probe_enterprise_server(&url)
}

#[tauri::command]
pub async fn start_local_workstation(app: AppHandle, runtime: State<'_, RuntimeManager>) -> Result<RuntimeSnapshot, String> {
    let res_dir = app
        .path()
        .resource_dir()
        .map_err(|e| format!("Cannot resolve Tauri resource directory: {e}"))?;
    let manifest_path = res_dir.join("backend-manifest.json");
    let dist_dir = res_dir.join("backend");
    runtime.start_managed_backend(&manifest_path, &dist_dir)
}

#[tauri::command]
pub fn stop_local_workstation(runtime: State<'_, RuntimeManager>) -> RuntimeSnapshot {
    runtime.stop_managed_backend()
}

#[tauri::command]
pub fn check_lab_prerequisites() -> LabPrerequisites {
    let docker_ok = Command::new("docker").arg("--version").output().map(|o| o.status.success()).unwrap_or(false);
    let compose_ok = Command::new("docker")
        .args(["compose", "version"])
        .output()
        .map(|o| o.status.success())
        .unwrap_or(false);
    LabPrerequisites {
        docker_installed: docker_ok,
        compose_available: compose_ok,
        note: "Mode C requires user-approved Docker Engine & Compose; ForensicNexus never silently installs system components.",
    }
}

#[tauri::command]
pub fn detect_engines() -> Vec<EngineInventoryItem> {
    detect_forensic_engines()
}

#[tauri::command]
pub fn get_sanitised_diagnostics() -> SanitisedDiagnostics {
    collect_sanitised_diagnostics()
}

/// Open the native OS file picker inside Rust and stream SHA-256 of the user-authorised file.
/// Frontend JavaScript NEVER supplies an arbitrary filesystem path over IPC.
#[tauri::command]
pub async fn select_and_hash_evidence(app: AppHandle) -> Result<Option<FileHashResult>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let picked = app
            .dialog()
            .file()
            .set_title("Select Evidence File (Read-Only SHA-256)")
            .blocking_pick_file();
        let Some(file_path) = picked else {
            return Ok(None);
        };
        let path_buf = file_path
            .into_path()
            .map_err(|e| format!("Selected item is not a local filesystem path: {e}"))?;
        let raw_str = path_buf.to_string_lossy().to_string();
        let valid = validate_evidence_file_path(&raw_str)?;
        let (sha256, size_bytes) = stream_sha256_file(&valid)?;
        Ok(Some(FileHashResult {
            canonical_path: valid.to_string_lossy().to_string(),
            sha256,
            size_bytes,
        }))
    })
    .await
    .map_err(|e| format!("Background hashing task error: {e}"))?
}

#[tauri::command]
pub fn store_credential_secure(account: String, secret: String) -> Result<(), String> {
    if account.trim().is_empty() || secret.is_empty() {
        return Err("Account and secret must be non-empty".into());
    }
    store_os_credential(account.trim(), &secret)
}

#[tauri::command]
pub async fn desktop_api_request(
    method: String,
    path: String,
    body_json: Option<String>,
    runtime: State<'_, RuntimeManager>,
) -> Result<serde_json::Value, String> {
    runtime.proxy_api_request(&method, &path, body_json.as_deref())
}
