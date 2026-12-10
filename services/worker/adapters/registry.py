"""Central allowlist of versioned forensic adapters."""

from __future__ import annotations

import shutil
from typing import Any

from .base import ForensicAdapter
from .browser_adapter import BrowserSqliteAdapter
from .cloud_network_malware_mobile_adapters import (
    CloudAuditAdapter,
    ExternalToolAdapter,
    MalwareStaticAdapter,
    MobileOTImportAdapter,
    NetworkEmailAdapter,
)
from .evtx_adapter import EvtxAdapter
from .file_metadata_adapter import FileMetadataAdapter
from .windows_artefacts_adapter import WindowsArtefactsAdapter

ADAPTER_REGISTRY: dict[str, ForensicAdapter] = {
    "file.metadata": FileMetadataAdapter(),
    "windows.evtx": EvtxAdapter(),
    "windows.artefacts": WindowsArtefactsAdapter(),
    "browser.sqlite": BrowserSqliteAdapter(),
    "cloud.audit": CloudAuditAdapter(),
    "network.pcap_email": NetworkEmailAdapter(),
    "malware.static": MalwareStaticAdapter(),
    "mobile_ot.import": MobileOTImportAdapter(),
    # External CLI allowlisted adapters (require pinned binaries in isolated worker image)
    "disk.tsk_fls": ExternalToolAdapter(
        method_id="disk.tsk_fls",
        method_version="1.0.0",
        binary_name="fls",
        default_args=["-r", "-m", "/"],
        supported_formats=["raw", "e01"],
        limitations="Requires The Sleuth Kit (fls) binary in isolated worker container.",
    ),
    "disk.libewf_info": ExternalToolAdapter(
        method_id="disk.libewf_info",
        method_version="1.0.0",
        binary_name="ewfinfo",
        default_args=[],
        supported_formats=["e01"],
        limitations="Requires libewf (ewfinfo) binary in isolated worker container.",
    ),
    "memory.volatility3": ExternalToolAdapter(
        method_id="memory.volatility3",
        method_version="1.0.0",
        binary_name="vol",
        default_args=["-f"],
        supported_formats=["raw-memory", "lime", "dmp"],
        limitations="Requires Volatility 3 (vol) and matching OS symbol tables in offline worker container.",
    ),
    "timeline.plaso": ExternalToolAdapter(
        method_id="timeline.plaso",
        method_version="1.0.0",
        binary_name="log2timeline.py",
        default_args=["--status_view", "none"],
        supported_formats=["raw", "e01", "evtx"],
        limitations="Requires Plaso (log2timeline.py) in isolated worker container.",
    ),
    "host.dissect": ExternalToolAdapter(
        method_id="host.dissect",
        method_version="1.0.0",
        binary_name="target-query",
        default_args=[],
        supported_formats=["raw", "e01", "vmdk"],
        limitations="Requires Dissect (target-query) in isolated worker container.",
    ),
    "network.zeek": ExternalToolAdapter(
        method_id="network.zeek",
        method_version="1.0.0",
        binary_name="zeek",
        default_args=["-C", "-r"],
        supported_formats=["pcap"],
        limitations="Requires Zeek binary in isolated worker container.",
    ),
    "network.tshark": ExternalToolAdapter(
        method_id="network.tshark",
        method_version="1.0.0",
        binary_name="tshark",
        default_args=["-T", "json", "-r"],
        supported_formats=["pcap", "pcapng"],
        limitations="Requires TShark (GPLv2 isolated CLI subprocess only).",
    ),
    "malware.yara": ExternalToolAdapter(
        method_id="malware.yara",
        method_version="1.0.0",
        binary_name="yara",
        default_args=["-s"],
        supported_formats=["binary", "raw"],
        limitations="Requires YARA binary and approved rule bundle.",
    ),
    "malware.capa": ExternalToolAdapter(
        method_id="malware.capa",
        method_version="1.0.0",
        binary_name="capa",
        default_args=["-j"],
        supported_formats=["pe", "elf"],
        limitations="Requires FLARE capa binary and offline ruleset.",
    ),
}


def get_adapter(method_id: str) -> ForensicAdapter | None:
    """Return allowlisted adapter or None."""
    return ADAPTER_REGISTRY.get(method_id)


def list_method_catalog() -> list[dict[str, Any]]:
    """Return full method catalog with real host availability status."""
    catalog: list[dict[str, Any]] = [
        {
            "method_id": "ingest.sha256",
            "method_version": "1.0.0",
            "tool_name": "forensicnexus-vault",
            "tool_version": "0.1.0",
            "supported_formats": ["raw", "evtx", "e01", "pcap", "archive", "binary", "log_export"],
            "limitations": "Proves byte consistency from ingest onward; does not prove source truthfulness.",
            "validation_status": "validated",
            "reviewer": "phase-1-gate",
            "approved_at": None,
        }
    ]
    for adapter in ADAPTER_REGISTRY.values():
        status = adapter.validation_status
        if isinstance(adapter, ExternalToolAdapter) and shutil.which(adapter.binary_name) is None:
            status = "unvalidated"
        catalog.append(
            {
                "method_id": adapter.method_id,
                "method_version": adapter.method_version,
                "tool_name": adapter.tool_name,
                "tool_version": adapter.tool_version,
                "supported_formats": adapter.supported_formats,
                "limitations": adapter.limitations,
                "validation_status": status,
                "reviewer": "phase-2-5-gate" if status == "validated" else None,
                "approved_at": None,
            }
        )
    return catalog
