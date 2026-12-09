"""File metadata, magic detection, Shannon entropy, and safe ZIP archive inspection adapter."""

from __future__ import annotations

import hashlib
from pathlib import Path
from typing import Any

from .base import AdapterResult, ExtractedArtefact, compute_shannon_entropy, validate_zip_archive

MAGIC_SIGNATURES: list[tuple[bytes, str]] = [
    (b"MZ", "application/x-dosexec (PE)"),
    (b"\x7fELF", "application/x-elf"),
    (b"PK\x03\x04", "application/zip"),
    (b"ElfFile\x00", "application/x-ms-evtx"),
    (b"EVF\t\r\n\xff\x00", "application/x-ewf-e01"),
    (b"\xd4\xc3\xb2\xa1", "application/vnd.tcpdump.pcap (LE)"),
    (b"\xa1\xb2\xc3\xd4", "application/vnd.tcpdump.pcap (BE)"),
    (b"%PDF-", "application/pdf"),
]


def detect_magic(header: bytes) -> str:
    for sig, label in MAGIC_SIGNATURES:
        if header.startswith(sig):
            return label
    return "application/octet-stream"


class FileMetadataAdapter:
    """Extracts deterministic file metadata, magic type, entropy, and safe ZIP member listing."""

    method_id = "file.metadata"
    method_version = "1.0.0"
    tool_name = "forensicnexus-file-inspector"
    tool_version = "0.1.0"
    supported_formats = ["raw", "binary", "archive", "evtx", "pcap", "e01", "log_export"]
    limitations = "Inspects file headers and ZIP central directory safely without executing or extracting files."
    validation_status = "validated"

    def run(self, evidence_path: Path, parameters: dict[str, Any]) -> AdapterResult:
        raw = evidence_path.read_bytes()
        sha256 = hashlib.sha256(raw).hexdigest()
        magic = detect_magic(raw[:16])
        entropy = compute_shannon_entropy(raw[: 1024 * 1024])

        payload: dict[str, Any] = {
            "size_bytes": len(raw),
            "sha256": sha256,
            "magic": magic,
            "shannon_entropy": entropy,
        }
        warnings: list[str] = []

        if magic == "application/zip":
            try:
                payload["archive_entries"] = validate_zip_archive(evidence_path)
            except ValueError as exc:
                return AdapterResult(
                    status="failed",
                    tool_name=self.tool_name,
                    tool_version=self.tool_version,
                    error=f"Unsafe archive rejected: {exc}",
                    warnings=[str(exc)],
                )

        art = ExtractedArtefact(locator={"offset": 0, "length": len(raw)}, payload=payload)
        return AdapterResult(
            status="completed",
            tool_name=self.tool_name,
            tool_version=self.tool_version,
            artefacts=[art],
            warnings=warnings,
        )
