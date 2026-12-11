//! Security primitives for ForensicNexus Desktop IPC, path safety, sidecar integrity, and OS keyring.

use sha2::{Digest, Sha256};
use std::fs::{self, File};
use std::io::{BufReader, Read};
use std::path::{Path, PathBuf};
use url::Url;

/// Validate an enterprise server URL for Mode A (requires HTTPS; rejects javascript/file/http).
pub fn validate_enterprise_url(raw: &str) -> Result<String, String> {
    let trimmed = raw.trim();
    let parsed = Url::parse(trimmed).map_err(|e| format!("Invalid URL: {e}"))?;
    if parsed.scheme() != "https" {
        return Err("Enterprise Mode A requires an https:// server URL with valid TLS".into());
    }
    if parsed.host_str().is_none() {
        return Err("Enterprise URL must include a valid hostname".into());
    }
    if !parsed.username().is_empty() || parsed.password().is_some() {
        return Err("Credentials must not be embedded inside the server URL".into());
    }
    Ok(trimmed.trim_end_matches('/').to_string())
}

/// Validate a user-selected evidence path: rejects NUL, '..' traversal, symlinks/reparse points, and non-files.
pub fn validate_evidence_file_path(raw_path: &str) -> Result<PathBuf, String> {
    if raw_path.is_empty() || raw_path.contains('\0') {
        return Err("Invalid empty or NUL-containing path".into());
    }
    let path = Path::new(raw_path);
    for comp in path.components() {
        if matches!(comp, std::path::Component::ParentDir) {
            return Err("Parent directory traversal ('..') is prohibited".into());
        }
    }
    let meta = fs::symlink_metadata(path).map_err(|e| format!("Cannot inspect file metadata: {e}"))?;
    if meta.file_type().is_symlink() {
        return Err("Symbolic links and reparse points are rejected for evidence import".into());
    }
    if !meta.is_file() {
        return Err("Evidence import path must reference a regular file".into());
    }
    fs::canonicalize(path).map_err(|e| format!("Cannot canonicalise evidence path: {e}"))
}

/// Compute streaming SHA-256 of a validated regular file (64 KiB chunks, O(1) memory).
pub fn stream_sha256_file(path: &Path) -> Result<(String, u64), String> {
    let file = File::open(path).map_err(|e| format!("Cannot open file read-only: {e}"))?;
    let mut reader = BufReader::with_capacity(64 * 1024, file);
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 65536];
    let mut total: u64 = 0;
    loop {
        let n = reader.read(&mut buf).map_err(|e| format!("Read error: {e}"))?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
        total += n as u64;
    }
    Ok((hex::encode(hasher.finalize()), total))
}

/// Verify bundled sidecar binary SHA-256 against expected manifest hash before spawning.
pub fn verify_executable_hash(exe_path: &Path, expected_sha256: &str) -> Result<(), String> {
    let (actual, _) = stream_sha256_file(exe_path)?;
    if actual != expected_sha256.to_lowercase() {
        return Err(format!(
            "Sidecar executable integrity check failed: expected {}, got {}",
            expected_sha256, actual
        ));
    }
    Ok(())
}

/// Store a secret in the native OS credential manager (never falls back to plaintext).
pub fn store_os_credential(account: &str, secret: &str) -> Result<(), String> {
    let entry = keyring::Entry::new("online.abarjun.forensicnexus", account)
        .map_err(|e| format!("OS credential store unavailable: {e}"))?;
    entry
        .set_password(secret)
        .map_err(|e| format!("Failed to store credential securely in OS keyring: {e}"))
}
