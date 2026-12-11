"use client";

import React, { useMemo, useState } from "react";
import { ArtefactItem, EventItem } from "@/lib/api";
import { IconBookmark } from "@/components/ui/Icons";
import { CopyHashChip, EmptyState, StatusBadge } from "@/components/ui/Primitives";

export function TimelineTab({
  events,
  artefacts,
  bookmarkedEventIds,
  onToggleBookmark,
}: {
  events: EventItem[];
  artefacts: ArtefactItem[];
  bookmarkedEventIds: string[];
  onToggleBookmark: (eventId: string) => void;
}) {
  const [showOriginalTime, setShowOriginalTime] = useState(false);
  const [viewMode, setViewMode] = useState<"spine" | "table">("spine");
  const [eventTypeFilter, setEventTypeFilter] = useState("all");
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const eventTypes = useMemo(
    () => Array.from(new Set(events.map((e) => e.event_type))).sort(),
    [events],
  );

  const artefactMap = useMemo(() => new Map(artefacts.map((a) => [a.id, a])), [artefacts]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (eventTypeFilter !== "all" && ev.event_type !== eventTypeFilter) return false;
      if (onlyBookmarked && !bookmarkedEventIds.includes(ev.id)) return false;
      if (!q) return true;
      return (
        ev.event_type.toLowerCase().includes(q) ||
        (ev.original_time ?? "").toLowerCase().includes(q) ||
        (ev.utc_time ?? "").toLowerCase().includes(q) ||
        ev.artefact_id.toLowerCase().includes(q)
      );
    });
  }, [events, eventTypeFilter, onlyBookmarked, bookmarkedEventIds, searchQuery]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? null,
    [events, selectedEventId],
  );

  const uncertainCount = useMemo(
    () => events.filter((e) => Boolean(e.uncertainty.missing_timezone)).length,
    [events],
  );

  return (
    <section className="card" style={{ marginBottom: 0 }}>
      <div className="card-header">
        <div>
          <h2 className="card-title">Temporal Intelligence ({filteredEvents.length} / {events.length} events)</h2>
          <p className="card-subtitle">
            Preserves verbatim original timestamps and UTC normalisation — ambiguous timezones are never silently assumed
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
          {uncertainCount > 0 && (
            <StatusBadge tone="unverified">{uncertainCount} missing TZ</StatusBadge>
          )}
          <button type="button" className="btn btn-sm" onClick={() => setShowOriginalTime((v) => !v)}>
            Clock: {showOriginalTime ? "Original Verbatim" : "Normalised UTC"}
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setViewMode((m) => (m === "spine" ? "table" : "spine"))}
          >
            View: {viewMode === "spine" ? "Visual Spine" : "Accessible Table"}
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center", marginBottom: "0.9rem" }}>
        <input
          type="search"
          aria-label="Search timeline events"
          className="input"
          style={{ maxWidth: "240px", padding: "0.34rem 0.6rem", fontSize: "0.78rem" }}
          placeholder="Search event type, timestamp, artefact..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <select
          aria-label="Filter by event category"
          className="select"
          style={{ width: "auto", padding: "0.34rem 0.6rem", fontSize: "0.78rem" }}
          value={eventTypeFilter}
          onChange={(e) => setEventTypeFilter(e.target.value)}
        >
          <option value="all">All event types ({eventTypes.length})</option>
          {eventTypes.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={`btn btn-sm ${onlyBookmarked ? "btn-primary" : ""}`}
          onClick={() => setOnlyBookmarked((v) => !v)}
        >
          <IconBookmark size={13} />
          <span>Bookmarked ({bookmarkedEventIds.length})</span>
        </button>
      </div>

      {filteredEvents.length === 0 ? (
        <EmptyState
          title="No timeline events match"
          description="Execute a forensic run (e.g. windows.evtx or cloud.audit) or relax the current filters."
        />
      ) : viewMode === "spine" ? (
        <div className="timeline-feed" aria-label="Chronological event feed">
          {filteredEvents.map((ev) => {
            const uncertain = Boolean(ev.uncertainty.missing_timezone);
            const isBookmarked = bookmarkedEventIds.includes(ev.id);
            const isSelected = selectedEventId === ev.id;
            return (
              <div
                key={ev.id}
                className={`timeline-item ${uncertain ? "timeline-item-uncertain" : ""}`}
                style={isSelected ? { borderColor: "var(--evidence)", background: "var(--surface-selected)" } : undefined}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
                    <span className="mono" style={{ color: "var(--evidence)", fontWeight: 650 }}>
                      {showOriginalTime ? (ev.original_time ?? "null") : (ev.utc_time ?? "UTC unknown (no TZ)")}
                    </span>
                    <strong style={{ color: "var(--text)" }}>{ev.event_type}</strong>
                    {uncertain ? (
                      <StatusBadge tone="unverified">Missing TZ (Not Assumed)</StatusBadge>
                    ) : (
                      <StatusBadge tone="verified">Explicit TZ</StatusBadge>
                    )}
                  </div>
                  <div style={{ fontSize: "0.71rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>
                    Original: <span className="mono">{ev.original_time ?? "n/a"}</span> &middot; UTC:{" "}
                    <span className="mono">{ev.utc_time ?? "null"}</span>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${isBookmarked ? "btn-primary" : ""}`}
                    onClick={() => onToggleBookmark(ev.id)}
                    aria-label={isBookmarked ? "Remove timeline bookmark" : "Bookmark timeline event"}
                  >
                    <IconBookmark size={12} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setSelectedEventId(isSelected ? null : ev.id)}
                  >
                    {isSelected ? "Hide Source" : "Inspect Source"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>UTC Normalised</th>
                <th>Original Verbatim</th>
                <th>Event Type</th>
                <th>Timezone Certainty</th>
                <th>Supporting Artefact</th>
              </tr>
            </thead>
            <tbody>
              {filteredEvents.map((ev) => (
                <tr key={ev.id}>
                  <td className="mono">{ev.utc_time ?? "null (ambiguous)"}</td>
                  <td className="mono">{ev.original_time ?? "null"}</td>
                  <td><strong>{ev.event_type}</strong></td>
                  <td>
                    {ev.uncertainty.missing_timezone ? (
                      <StatusBadge tone="unverified">Missing TZ</StatusBadge>
                    ) : (
                      <StatusBadge tone="verified">Explicit TZ</StatusBadge>
                    )}
                  </td>
                  <td><CopyHashChip value={ev.artefact_id} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedEvent && (
        <div
          style={{
            marginTop: "0.9rem",
            padding: "0.8rem 0.95rem",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--evidence)",
            background: "var(--code-bg)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.45rem", flexWrap: "wrap" }}>
            <strong>Event Source Citation &amp; Artefact Provenance</strong>
            <CopyHashChip label="Artefact" value={selectedEvent.artefact_id} />
          </div>
          <pre className="mono" style={{ margin: 0, maxHeight: "200px", overflow: "auto", color: "var(--text-secondary)" }}>
            {JSON.stringify(
              {
                event_type: selectedEvent.event_type,
                original_time: selectedEvent.original_time,
                utc_time: selectedEvent.utc_time,
                uncertainty: selectedEvent.uncertainty,
                artefact: artefactMap.get(selectedEvent.artefact_id) ?? "Not loaded in current page",
              },
              null,
              2,
            )}
          </pre>
        </div>
      )}
    </section>
  );
}
