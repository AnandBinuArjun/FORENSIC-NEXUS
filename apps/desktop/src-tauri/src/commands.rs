//! Allowlisted Tauri IPC commands for ForensicNexus Desktop.

use crate::diagnostics::{collect_sanitised_diagnostics, detect_forensic_engines, EngineInventoryItem, SanitisedDiagnostics};
use crate::runtime::{RuntimeManager, RuntimeSnapshot, RuntimeState};
use crate::security::{store_os_credential, stream_sha256_file, validate_enterprise_url, validate_evidence_file_path};
use serde::Serialize;
use tauri::State;

#[derive(Debug, Serialize)]
pub struct FileHashResult {
    pub canonical_path: String,
    pub sha256: String,
    pub size_bytes: u64,
}

#[tauri::command]
pub fn get_runtime_status(runtime: State<'_, RuntimeManager>) -> RuntimeSnapshot {
    runtime.snapshot()
}

#[tauri::command]
pub fn configure_enterprise_mode(url: String, runtime: State<'_, RuntimeManager>) -> Result<RuntimeSnapshot, String> {
    let clean = validate_enterprise_url(&url)?;
    runtime.set_mode(
        "remote_enterprise",
        Some(clean),
        RuntimeState::Ready,
        "Configured for Mode A (Remote Enterprise Client over HTTPS).",
    );
    Ok(runtime.snapshot())
}

#[tauri::command]
pub fn detect_engines() -> Vec<EngineInventoryItem> {
    detect_forensic_engines()
}

#[tauri::command]
pub fn get_sanitised_diagnostics() -> SanitisedDiagnostics {
    collect_sanitised_diagnostics()
}

#[tauri::command]
pub fn compute_evidence_sha256(path: String) -> Result<FileHashResult, String> {
    let valid = validate_evidence_file_path(&path)?;
    let (sha256, size_bytes) = stream_sha256_file(&valid)?;
    Ok(FileHashResult {
        canonical_path: valid.to_string_lossy().to_string(),
        sha256,
        size_bytes,
    })
}

#[tauri::command]
pub fn store_credential_secure(account: String, secret: String) -> Result<(), String> {
    if account.trim().is_empty() || secret.is_empty() {
        return Err("Account and secret must be non-empty".into());
    }
    store_os_credential(account.trim(), &secret)
}
