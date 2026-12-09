"""Windows Event Log (EVTX XML / JSONL export) forensic adapter."""

from __future__ import annotations

import json
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

from .base import AdapterResult, ExtractedArtefact, ExtractedEdge, ExtractedEvent, parse_timestamp_strict


class EvtxAdapter:
    """
    Parses Windows Event XML (<Event>/<Events>) and EVTX JSONL exports.
    Binary ElfFile EVTX containers without python-evtx fail visibly as unsupported format.
    """

    method_id = "windows.evtx"
    method_version = "1.0.0"
    tool_name = "forensicnexus-evtx-parser"
    tool_version = "0.1.0"
    supported_formats = ["evtx-xml", "evtx-jsonl"]
    limitations = (
        "Parses exported Windows Event XML and JSONL natively. Raw binary ElfFile EVTX requires "
        "optional python-evtx / evtx_dump binary; unsupported binary inputs fail visibly."
    )
    validation_status = "validated"

    def run(self, evidence_path: Path, parameters: dict[str, Any]) -> AdapterResult:
        raw = evidence_path.read_bytes()
        if raw.startswith(b"ElfFile\x00"):
            return AdapterResult(
                status="failed",
                tool_name=self.tool_name,
                tool_version=self.tool_version,
                error="Unsupported binary ElfFile EVTX without installed evtx_dump/python-evtx dependency",
                warnings=["Binary EVTX parser dependency unavailable on host; export to EVTX XML or JSONL"],
            )

        text = raw.decode("utf-8", errors="replace").strip()
        if not text:
            return AdapterResult(
                status="failed",
                tool_name=self.tool_name,
                tool_version=self.tool_version,
                error="Empty EVTX input",
            )

        if text.startswith("<"):
            return self._parse_xml(text)
        return self._parse_jsonl(text)

    def _parse_xml(self, text: str) -> AdapterResult:
        artefacts: list[ExtractedArtefact] = []
        events: list[ExtractedEvent] = []
        edges: list[ExtractedEdge] = []
        warnings: list[str] = []

        try:
            root = ET.fromstring(text)
        except ET.ParseError as exc:
            return AdapterResult(
                status="failed",
                tool_name=self.tool_name,
                tool_version=self.tool_version,
                error=f"Malformed EVTX XML: {exc}",
            )

        event_elems = [root] if root.tag.endswith("Event") else [e for e in root.iter() if e.tag.endswith("Event")]
        for idx, elem in enumerate(event_elems):
            event_id = _find_text(elem, "EventID")
            computer = _find_text(elem, "Computer")
            channel = _find_text(elem, "Channel")
            record_id = _find_text(elem, "EventRecordID") or str(idx + 1)
            time_created = None
            for child in elem.iter():
                if child.tag.endswith("TimeCreated"):
                    time_created = child.attrib.get("SystemTime")
                    break
            data_fields: dict[str, str] = {}
            for child in elem.iter():
                if child.tag.endswith("Data") and "Name" in child.attrib:
                    data_fields[child.attrib["Name"]] = child.text or ""

            if not event_id:
                warnings.append(f"Record {idx + 1}: missing EventID")
                continue

            ts = parse_timestamp_strict(time_created)
            art_idx = len(artefacts)
            artefacts.append(
                ExtractedArtefact(
                    locator={"format": "evtx-xml", "record_id": record_id, "index": idx},
                    payload={
                        "event_id": event_id,
                        "channel": channel,
                        "computer": computer,
                        "time_created": time_created,
                        "data": data_fields,
                    },
                )
            )
            events.append(ExtractedEvent(artefact_index=art_idx, event_type=f"windows.evtx.{event_id}", timestamp=ts))

            user = data_fields.get("TargetUserName") or data_fields.get("SubjectUserName")
            if user and computer:
                edges.append(
                    ExtractedEdge(
                        artefact_index=art_idx,
                        source_type="user",
                        source_label=user,
                        relation=f"evtx_{event_id}",
                        target_type="host",
                        target_label=computer,
                    )
                )

        status = "partial" if warnings and artefacts else ("completed" if artefacts else "failed")
        return AdapterResult(
            status=status,
            tool_name=self.tool_name,
            tool_version=self.tool_version,
            artefacts=artefacts,
            events=events,
            edges=edges,
            warnings=warnings,
            error=None if artefacts else "No valid Event records found",
        )

    def _parse_jsonl(self, text: str) -> AdapterResult:
        artefacts: list[ExtractedArtefact] = []
        events: list[ExtractedEvent] = []
        edges: list[ExtractedEdge] = []
        warnings: list[str] = []

        for line_no, line in enumerate(text.splitlines(), start=1):
            s = line.strip()
            if not s:
                continue
            try:
                rec = json.loads(s)
                if not isinstance(rec, dict) or "event_id" not in rec:
                    warnings.append(f"Line {line_no}: missing required 'event_id'")
                    continue
            except json.JSONDecodeError as exc:
                warnings.append(f"Line {line_no}: malformed JSON ({exc})")
                continue

            ts = parse_timestamp_strict(rec.get("timestamp") or rec.get("time_created"))
            art_idx = len(artefacts)
            artefacts.append(
                ExtractedArtefact(
                    locator={"format": "evtx-jsonl", "line": line_no, "record_id": str(rec.get("record_id", line_no))},
                    payload=rec,
                )
            )
            events.append(
                ExtractedEvent(
                    artefact_index=art_idx,
                    event_type=f"windows.evtx.{rec['event_id']}",
                    timestamp=ts,
                )
            )
            if rec.get("user") and rec.get("computer"):
                edges.append(
                    ExtractedEdge(
                        artefact_index=art_idx,
                        source_type="user",
                        source_label=str(rec["user"]),
                        relation=f"evtx_{rec['event_id']}",
                        target_type="host",
                        target_label=str(rec["computer"]),
                    )
                )

        status = "partial" if warnings and artefacts else ("completed" if artefacts else "failed")
        return AdapterResult(
            status=status,
            tool_name=self.tool_name,
            tool_version=self.tool_version,
            artefacts=artefacts,
            events=events,
            edges=edges,
            warnings=warnings,
            error=None if artefacts else "No valid EVTX JSONL records parsed",
        )


def _find_text(elem: ET.Element, suffix: str) -> str | None:
    for child in elem.iter():
        if child.tag.endswith(suffix) and child.text:
            return child.text.strip()
    return None
