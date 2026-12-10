"""Phase 8: Read-only Browser SQLite artefact adapter (Chromium History & Firefox Places)."""

from __future__ import annotations

import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from .base import AdapterResult, ExtractedArtefact, ExtractedEdge, ExtractedEvent, NormalizedTimestamp

WEBKIT_EPOCH = datetime(1601, 1, 1, tzinfo=timezone.utc)


def _webkit_to_ts(microseconds: int | None) -> NormalizedTimestamp:
    if not microseconds or microseconds <= 0:
        return NormalizedTimestamp(original_time=str(microseconds), utc_time=None, uncertainty={"missing_timestamp": True})
    dt = WEBKIT_EPOCH + timedelta(microseconds=int(microseconds))
    return NormalizedTimestamp(
        original_time=str(microseconds),
        utc_time=dt,
        uncertainty={"clock_source": "chromium_webkit_microseconds_utc", "timezone_assumed": False},
    )


def _prtime_to_ts(microseconds: int | None) -> NormalizedTimestamp:
    if not microseconds or microseconds <= 0:
        return NormalizedTimestamp(original_time=str(microseconds), utc_time=None, uncertainty={"missing_timestamp": True})
    dt = datetime.fromtimestamp(int(microseconds) / 1_000_000.0, tz=timezone.utc)
    return NormalizedTimestamp(
        original_time=str(microseconds),
        utc_time=dt,
        uncertainty={"clock_source": "firefox_prtime_microseconds_utc", "timezone_assumed": False},
    )


class BrowserSqliteAdapter:
    """Read-only parser for Chromium History and Firefox Places SQLite databases."""

    method_id = "browser.sqlite"
    method_version = "1.0.0"
    tool_name = "forensicnexus-browser-sqlite"
    tool_version = "0.1.0"
    supported_formats = ["chromium-history-sqlite", "firefox-places-sqlite"]
    limitations = (
        "Reads committed SQLite tables strictly read-only (immutable=1). Uncommitted WAL/freelist "
        "deleted records require dedicated SQLite carving; URL presence alone does not prove deliberate user viewing."
    )
    validation_status = "validated"

    def run(self, evidence_path: Path, parameters: dict[str, Any]) -> AdapterResult:
        raw_head = evidence_path.read_bytes()[:16]
        if not raw_head.startswith(b"SQLite format 3\x00"):
            return AdapterResult(
                status="failed",
                tool_name=self.tool_name,
                tool_version=self.tool_version,
                error="Unsupported format: not a valid SQLite 3 database header",
            )

        artefacts: list[ExtractedArtefact] = []
        events: list[ExtractedEvent] = []
        edges: list[ExtractedEdge] = []
        warnings: list[str] = []

        clean_path = str(evidence_path)
        if clean_path.startswith("\\\\?\\"):
            clean_path = clean_path[4:]
        uri = f"file:{Path(clean_path).as_posix()}?mode=ro&immutable=1"
        try:
            conn = sqlite3.connect(uri, uri=True)
        except sqlite3.Error as exc:
            return AdapterResult(status="failed", tool_name=self.tool_name, tool_version=self.tool_version, error=str(exc))

        try:
            tables = {r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}

            if "urls" in tables:
                for row in conn.execute("SELECT id, url, title, visit_count, last_visit_time FROM urls LIMIT 1000").fetchall():
                    rid, url, title, visits, last_visit = row
                    art_idx = len(artefacts)
                    artefacts.append(
                        ExtractedArtefact(
                            locator={"format": "chromium-history", "table": "urls", "row_id": rid},
                            payload={"url": url, "title": title, "visit_count": visits, "last_visit_time": last_visit},
                        )
                    )
                    events.append(ExtractedEvent(artefact_index=art_idx, event_type="browser.chromium.visit", timestamp=_webkit_to_ts(last_visit)))
                    if url:
                        edges.append(
                            ExtractedEdge(
                                artefact_index=art_idx,
                                source_type="browser_profile",
                                source_label="chromium",
                                relation="visited_url",
                                target_type="url",
                                target_label=str(url)[:256],
                            )
                        )

            if "moz_places" in tables:
                for row in conn.execute("SELECT id, url, title, visit_count, last_visit_date FROM moz_places LIMIT 1000").fetchall():
                    rid, url, title, visits, last_visit = row
                    art_idx = len(artefacts)
                    artefacts.append(
                        ExtractedArtefact(
                            locator={"format": "firefox-places", "table": "moz_places", "row_id": rid},
                            payload={"url": url, "title": title, "visit_count": visits, "last_visit_date": last_visit},
                        )
                    )
                    events.append(ExtractedEvent(artefact_index=art_idx, event_type="browser.firefox.visit", timestamp=_prtime_to_ts(last_visit)))

            if not artefacts:
                warnings.append(f"No supported Chromium ('urls') or Firefox ('moz_places') rows found; tables={sorted(tables)}")
        finally:
            conn.close()

        return AdapterResult(
            status="completed" if artefacts else "failed",
            tool_name=self.tool_name,
            tool_version=self.tool_version,
            artefacts=artefacts,
            events=events,
            edges=edges,
            warnings=warnings,
            error=None if artefacts else "No browser artefacts extracted",
        )
