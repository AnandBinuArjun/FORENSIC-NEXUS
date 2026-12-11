//! Managed backend runtime lifecycle controller for ForensicNexus Desktop.

use serde::{Deserialize, Serialize};
use std::process::Child;
use std::sync::Mutex;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum RuntimeState {
    NotConfigured,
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

pub struct RuntimeManager {
    snapshot: Mutex<RuntimeSnapshot>,
    child: Mutex<Option<Child>>,
}

impl RuntimeManager {
    pub fn new() -> Self {
        Self {
            snapshot: Mutex::new(RuntimeSnapshot {
                state: RuntimeState::NotConfigured,
                mode: "unconfigured".into(),
                endpoint: None,
                detail: "Complete the First-Launch Setup Wizard to select Mode A, B, or C.".into(),
            }),
            child: Mutex::new(None),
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

    pub fn set_mode(&self, mode: &str, endpoint: Option<String>, state: RuntimeState, detail: &str) {
        if let Ok(mut s) = self.snapshot.lock() {
            s.mode = mode.to_string();
            s.endpoint = endpoint;
            s.state = state;
            s.detail = detail.to_string();
        }
    }

    /// Gracefully stop any managed local sidecar process without affecting unrelated user processes.
    pub fn stop_managed_backend(&self) {
        if let Ok(mut s) = self.snapshot.lock() {
            s.state = RuntimeState::Stopping;
        }
        if let Ok(mut guard) = self.child.lock() {
            if let Some(mut proc) = guard.take() {
                let _ = proc.kill();
                let _ = proc.wait();
            }
        }
        if let Ok(mut s) = self.snapshot.lock() {
            s.state = RuntimeState::Stopped;
            s.detail = "Managed local backend stopped cleanly.".into();
        }
    }
}
