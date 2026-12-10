"""Base types, strict timestamp normalization, archive safety guards, and allowlisted subprocess runner."""

from __future__ import annotations

import hashlib
import math
import shutil
import subprocess
import zipfile
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Protocol


@dataclass(frozen=True)
class NormalizedTimestamp:
    original_time: str | None
    utc_time: datetime | None
    uncertainty: dict[str, Any]


def parse_timestamp_strict(raw_ts: str | None) -> NormalizedTimestamp:
    """
    Parse ISO-8601 timestamp strictly per FN-05 / FORENSIC_METHODOLOGY.md.
    NEVER silently assume UTC when timezone/offset is missing.
    """
    if not raw_ts or not raw_ts.strip():
        return NormalizedTimestamp(
            original_time=raw_ts,
            utc_time=None,
            uncertainty={"missing_timestamp": True, "timezone_assumed": False},
        )
    s = raw_ts.strip()
    try:
        iso_candidate = s[:-1] + "+00:00" if s.endswith("Z") else s
        dt = datetime.fromisoformat(iso_candidate)
    except ValueError:
        return NormalizedTimestamp(
            original_time=s,
            utc_time=None,
            uncertainty={"parse_error": True, "timezone_assumed": False},
        )

    if dt.tzinfo is None:
        return NormalizedTimestamp(
            original_time=s,
            utc_time=None,
            uncertainty={"missing_timezone": True, "timezone_assumed": False},
        )

    return NormalizedTimestamp(
        original_time=s,
        utc_time=dt.astimezone(timezone.utc),
        uncertainty={
            "missing_timezone": False,
            "timezone_assumed": False,
            "original_offset": dt.utcoffset().total_seconds() if dt.utcoffset() else 0.0,
        },
    )


def compute_shannon_entropy(data: bytes) -> float:
    """Compute Shannon entropy (0.0 to 8.0) of a byte buffer."""
    if not data:
        return 0.0
    counts = [0] * 256
    for b in data:
        counts[b] += 1
    total = len(data)
    entropy = 0.0
    for c in counts:
        if c:
            p = c / total
            entropy -= p * math.log2(p)
    return round(entropy, 4)


def validate_zip_archive(
    path: Path,
    *,
    max_entries: int = 1000,
    max_expanded_bytes: int = 50 * 1024 * 1024,
    max_ratio: float = 100.0,
) -> list[dict[str, Any]]:
    """
    Safely inspect a ZIP archive without extracting to disk.
    Rejects path traversal ('..', absolute paths), symlinks, and zip bombs.
    """
    entries: list[dict[str, Any]] = []
    total_uncompressed = 0
    with zipfile.ZipFile(path, "r") as zf:
        infos = zf.infolist()
        if len(infos) > max_entries:
            raise ValueError(f"Archive entry count ({len(infos)}) exceeds limit ({max_entries})")
        for info in infos:
            name = info.filename
            if name.startswith("/") or name.startswith("\\") or ".." in Path(name).parts or ":" in name:
                raise ValueError(f"Unsafe archive member path rejected: {name!r}")
            # Unix symlink check (0o120000 in upper 16 bits of external_attr)
            if ((info.external_attr >> 16) & 0o170000) == 0o120000:
                raise ValueError(f"Symlink archive member rejected: {name!r}")
            total_uncompressed += info.file_size
            if total_uncompressed > max_expanded_bytes:
                raise ValueError(f"Archive expanded size ({total_uncompressed}) exceeds limit ({max_expanded_bytes})")
            if info.compress_size > 0 and (info.file_size / info.compress_size) > max_ratio:
                raise ValueError(f"Suspicious archive compression ratio rejected for {name!r}")
            entries.append(
                {
                    "filename": name,
                    "file_size": info.file_size,
                    "compress_size": info.compress_size,
                    "crc32": f"{info.CRC:08x}",
                }
            )
    return entries


def run_allowlisted_command(
    binary_name: str,
    args: list[str],
    *,
    timeout_seconds: int = 60,
) -> tuple[bool, int, str, str]:
    """
    Execute an allowlisted external binary using an argument array (never shell=True).
    Returns (binary_available, exit_code, stdout, stderr).
    """
    resolved = shutil.which(binary_name)
    if not resolved:
        return False, -1, "", f"Allowlisted binary '{binary_name}' is not installed on this worker host"
    try:
        proc = subprocess.run(
            [resolved, *args],
            shell=False,
            capture_output=True,
            text=True,
            timeout=timeout_seconds,
            check=False,
        )
    except subprocess.TimeoutExpired:
        return True, -1, "", f"Allowlisted binary '{binary_name}' timed out after {timeout_seconds}s"
    return True, proc.returncode, proc.stdout, proc.stderr


@dataclass
class ExtractedArtefact:
    locator: dict[str, Any]
    payload: dict[str, Any]
    digest: str = ""

    def __post_init__(self) -> None:
        if not self.digest:
            import json

            raw = json.dumps({"locator": self.locator, "payload": self.payload}, sort_keys=True).encode("utf-8")
            self.digest = hashlib.sha256(raw).hexdigest()


@dataclass
class ExtractedEvent:
    artefact_index: int
    event_type: str
    timestamp: NormalizedTimestamp


@dataclass
class ExtractedEdge:
    artefact_index: int
    source_type: str
    source_label: str
    relation: str
    target_type: str
    target_label: str
    assertion_type: str = "observed"
    confidence: float = 1.0


@dataclass
class AdapterResult:
    status: str  # completed | partial | failed
    tool_name: str
    tool_version: str
    artefacts: list[ExtractedArtefact] = field(default_factory=list)
    events: list[ExtractedEvent] = field(default_factory=list)
    edges: list[ExtractedEdge] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    error: str | None = None


class ForensicAdapter(Protocol):
    method_id: str
    method_version: str
    tool_name: str
    tool_version: str
    supported_formats: list[str]
    limitations: str
    validation_status: str

    def run(self, evidence_path: Path, parameters: dict[str, Any]) -> AdapterResult: ...
