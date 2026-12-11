//! Honest local system diagnostics and forensic engine inventory (sanitised — zero secrets/evidence).

use serde::Serialize;
use std::env;
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize)]
pub struct EngineInventoryItem {
    pub id: &'static str,
    pub name: &'static str,
    pub binary: &'static str,
    pub installed: bool,
    pub platform_supported: bool,
    pub execution_validated: bool,
    pub external_validated: bool,
    pub licence: &'static str,
    pub limitations: &'static str,
}

#[derive(Debug, Clone, Serialize)]
pub struct SanitisedDiagnostics {
    pub app_version: &'static str,
    pub os: &'static str,
    pub arch: &'static str,
    pub cloud_ai_enabled: bool,
    pub engines: Vec<EngineInventoryItem>,
}

fn find_in_path(binary: &str) -> Option<PathBuf> {
    let path_var = env::var_os("PATH")?;
    for dir in env::split_paths(&path_var) {
        let candidate = dir.join(binary);
        if candidate.is_file() {
            return Some(candidate);
        }
        #[cfg(target_os = "windows")]
        {
            let exe = dir.join(format!("{binary}.exe"));
            if exe.is_file() {
                return Some(exe);
            }
        }
    }
    None
}

pub fn detect_forensic_engines() -> Vec<EngineInventoryItem> {
    let is_linux = cfg!(target_os = "linux");
    vec![
        EngineInventoryItem {
            id: "disk.tsk_fls",
            name: "The Sleuth Kit (fls)",
            binary: "fls",
            installed: find_in_path("fls").is_some(),
            platform_supported: is_linux,
            execution_validated: is_linux,
            external_validated: false,
            licence: "IPL-1.0 / CPL-1.0",
            limitations: "Requires Linux container sandbox or remote enterprise server on Windows.",
        },
        EngineInventoryItem {
            id: "malware.yara",
            name: "YARA",
            binary: "yara",
            installed: find_in_path("yara").is_some(),
            platform_supported: true,
            execution_validated: is_linux,
            external_validated: false,
            licence: "BSD-3-Clause",
            limitations: "3x repeatability validated in Linux sandbox; rule packs require operator curation.",
        },
        EngineInventoryItem {
            id: "memory.volatility3",
            name: "Volatility 3",
            binary: "vol",
            installed: find_in_path("vol").is_some(),
            platform_supported: is_linux,
            execution_validated: false,
            external_validated: false,
            licence: "SL-1.0",
            limitations: "BLOCKED (Case 03): disabled by default in production pending reference RAM dump validation.",
        },
        EngineInventoryItem {
            id: "disk.libewf_info",
            name: "libewf (ewfinfo)",
            binary: "ewfinfo",
            installed: find_in_path("ewfinfo").is_some(),
            platform_supported: is_linux,
            execution_validated: false,
            external_validated: false,
            licence: "LGPL-3.0",
            limitations: "Disabled by default in production pending external E01 corpus validation.",
        },
        EngineInventoryItem {
            id: "network.tshark",
            name: "TShark",
            binary: "tshark",
            installed: find_in_path("tshark").is_some(),
            platform_supported: true,
            execution_validated: false,
            external_validated: false,
            licence: "GPL-2.0",
            limitations: "Disabled by default in production pending isolated sandbox validation.",
        },
        EngineInventoryItem {
            id: "ai.ollama",
            name: "Ollama (Optional Local AI)",
            binary: "ollama",
            installed: find_in_path("ollama").is_some(),
            platform_supported: true,
            execution_validated: false,
            external_validated: false,
            licence: "MIT",
            limitations: "Disabled by default in production; models are never bundled or auto-downloaded.",
        },
    ]
}

pub fn collect_sanitised_diagnostics() -> SanitisedDiagnostics {
    SanitisedDiagnostics {
        app_version: env!("CARGO_PKG_VERSION"),
        os: env::consts::OS,
        arch: env::consts::ARCH,
        cloud_ai_enabled: false,
        engines: detect_forensic_engines(),
    }
}
