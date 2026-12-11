// Prevents additional console window on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod diagnostics;
mod runtime;
mod security;

use runtime::RuntimeManager;
use tauri::{Manager, RunEvent};

fn main() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(RuntimeManager::new())
        .invoke_handler(tauri::generate_handler![
            commands::get_runtime_status,
            commands::configure_enterprise_mode,
            commands::start_local_workstation,
            commands::stop_local_workstation,
            commands::check_lab_prerequisites,
            commands::detect_engines,
            commands::get_sanitised_diagnostics,
            commands::select_and_hash_evidence,
            commands::store_credential_secure,
            commands::desktop_api_request,
        ])
        .build(tauri::generate_context!())
        .expect("Failed to initialise ForensicNexus Desktop runtime");

    app.run(|app_handle, event| {
        if let RunEvent::Exit = event {
            if let Some(rm) = app_handle.try_state::<RuntimeManager>() {
                rm.stop_managed_backend();
            }
        }
    });
}
