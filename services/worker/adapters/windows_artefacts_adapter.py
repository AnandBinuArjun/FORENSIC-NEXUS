"""Phase 5: Windows binary artefact parser (Recycle Bin $I metadata & Shell Link .lnk headers)."""

from __future__ import annotations

import struct
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from .base import AdapterResult, ExtractedArtefact, ExtractedEvent, NormalizedTimestamp

FILETIME_EPOCH = datetime(1601, 1, 1, tzinfo=timezone.utc)
LNK_CLSID = bytes.fromhex("0114020000000000c000000000000046")


def _filetime_to_ts(ft: int) -> NormalizedTimestamp:
    if ft <= 0:
        return NormalizedTimestamp(original_time=str(ft), utc_time=None, uncertainty={"missing_timestamp": True})
    dt = FILETIME_EPOCH + timedelta(microseconds=ft // 10)
    return NormalizedTimestamp(
        original_time=str(ft),
        utc_time=dt,
        uncertainty={"clock_source": "windows_filetime_100ns_utc", "timezone_assumed": False},
    )


class WindowsArtefactsAdapter:
    """
    Parses Windows Recycle Bin $I metadata (v1/v2) and Shell Link (.lnk) binary headers.
    Documents explicit interpretation limitations (artefact presence != definitive proof of user intent).
    """

    method_id = "windows.artefacts"
    method_version = "1.0.0"
    tool_name = "forensicnexus-win-artefacts"
    tool_version = "0.1.0"
    supported_formats = ["windows-lnk", "windows-recyclebin-i"]
    limitations = (
        "Parses Shell Link (.lnk) header timestamps/size and Recycle Bin $I v1/v2 deletion metadata. "
        "Existence of a LNK or $I artefact alone does not definitively prove manual user execution or intent."
    )
    validation_status = "validated"

    def run(self, evidence_path: Path, parameters: dict[str, Any]) -> AdapterResult:
        raw = evidence_path.read_bytes()
        if len(raw) >= 76 and raw[:4] == b"\x4c\x00\x00\x00" and raw[4:20] == LNK_CLSID:
            return self._parse_lnk(raw)
        if len(raw) >= 28 and struct.unpack("<Q", raw[:8])[0] in (1, 2):
            return self._parse_recycle_i(raw)
        return AdapterResult(
            status="failed",
            tool_name=self.tool_name,
            tool_version=self.tool_version,
            error="Unsupported Windows binary artefact (expected .lnk Shell Link or Recycle Bin $I v1/v2 header)",
        )

    def _parse_lnk(self, raw: bytes) -> AdapterResult:
        link_flags, file_attrs, ctime, atime, wtime, file_size = struct.unpack("<IIQQQI", raw[20:56])
        art = ExtractedArtefact(
            locator={"format": "windows-lnk", "offset": 0, "length": 76},
            payload={
                "link_flags": hex(link_flags),
                "file_attributes": hex(file_attrs),
                "target_file_size": file_size,
                "creation_filetime": ctime,
                "access_filetime": atime,
                "write_filetime": wtime,
                "limitation_note": "LNK header proves link metadata only; does not independently prove execution.",
            },
        )
        events = [
            ExtractedEvent(artefact_index=0, event_type="windows.lnk.target_created", timestamp=_filetime_to_ts(ctime)),
            ExtractedEvent(artefact_index=0, event_type="windows.lnk.target_modified", timestamp=_filetime_to_ts(wtime)),
        ]
        return AdapterResult(status="completed", tool_name=self.tool_name, tool_version=self.tool_version, artefacts=[art], events=events)

    def _parse_recycle_i(self, raw: bytes) -> AdapterResult:
        version, orig_size, del_ft = struct.unpack("<QQQ", raw[:24])
        if version == 2:
            path_chars = struct.unpack("<I", raw[24:28])[0]
            path_bytes = raw[28 : 28 + path_chars * 2]
        else:
            path_bytes = raw[24:544]
        orig_path = path_bytes.decode("utf-16-le", errors="replace").rstrip("\x00")

        art = ExtractedArtefact(
            locator={"format": f"windows-recyclebin-i-v{version}", "offset": 0, "length": len(raw)},
            payload={
                "header_version": version,
                "original_size_bytes": orig_size,
                "deletion_filetime": del_ft,
                "original_path": orig_path,
            },
        )
        events = [ExtractedEvent(artefact_index=0, event_type="windows.recyclebin.deleted", timestamp=_filetime_to_ts(del_ft))]
        return AdapterResult(status="completed", tool_name=self.tool_name, tool_version=self.tool_version, artefacts=[art], events=events)
