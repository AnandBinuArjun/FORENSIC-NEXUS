"use client";

import React, { useMemo, useState } from "react";
import { GraphEdgeItem, GraphNodeItem } from "@/lib/api";
import { CopyHashChip, StatusBadge } from "@/components/ui/Primitives";

export function EntityGraphCanvas({
  nodes,
  edges,
}: {
  nodes: GraphNodeItem[];
  edges: GraphEdgeItem[];
}) {
  const [zoom, setZoom] = useState(1);
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const [assertionFilter, setAssertionFilter] = useState<"all" | "observed" | "inferred">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [focusMode, setFocusMode] = useState(false);

  const filteredEdges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return edges.filter((e) => {
      if (assertionFilter === "observed" && e.assertion_type !== "observed") return false;
      if (assertionFilter === "inferred" && e.assertion_type === "observed") return false;
      if (focusMode && selectedLabel && e.source_label !== selectedLabel && e.target_label !== selectedLabel) {
        return false;
      }
      if (!q) return true;
      return (
        e.source_label.toLowerCase().includes(q) ||
        e.target_label.toLowerCase().includes(q) ||
        e.relation.toLowerCase().includes(q)
      );
    });
  }, [edges, assertionFilter, focusMode, selectedLabel, searchQuery]);

  const sources = useMemo(() => Array.from(new Set(filteredEdges.map((e) => e.source_label))), [filteredEdges]);
  const targets = useMemo(() => Array.from(new Set(filteredEdges.map((e) => e.target_label))), [filteredEdges]);

  const rowHeight = 76;
  const svgHeight = Math.max(260, Math.max(sources.length, targets.length) * rowHeight + 70);
  const svgWidth = 860;

  const sourcePos = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    sources.forEach((s, i) => {
      const spacing = svgHeight / (sources.length + 1);
      map.set(s, { x: 165, y: spacing * (i + 1) });
    });
    return map;
  }, [sources, svgHeight]);

  const targetPos = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    targets.forEach((t, i) => {
      const spacing = svgHeight / (targets.length + 1);
      map.set(t, { x: 695, y: spacing * (i + 1) });
    });
    return map;
  }, [targets, svgHeight]);

  // Prevent overlapping labels when multiple edges connect the same (source, target) pair
  const pairOffsetMap = useMemo(() => {
    const counts = new Map<string, number>();
    const offsets = new Map<string, number>();
    filteredEdges.forEach((e) => {
      const key = `${e.source_label}::${e.target_label}`;
      const idx = counts.get(key) ?? 0;
      counts.set(key, idx + 1);
      offsets.set(e.id, idx);
    });
    return { counts, offsets };
  }, [filteredEdges]);

  const selectedEdges = useMemo(() => {
    if (!selectedLabel) return [];
    return filteredEdges.filter((e) => e.source_label === selectedLabel || e.target_label === selectedLabel);
  }, [filteredEdges, selectedLabel]);

  const selectedNodeMeta = useMemo(
    () => nodes.find((n) => n.label === selectedLabel) ?? null,
    [nodes, selectedLabel],
  );

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.65rem", flexWrap: "wrap", gap: "0.5rem" }}>
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="search"
            aria-label="Search graph entities or relations"
            className="input"
            style={{ width: "190px", padding: "0.3rem 0.55rem", fontSize: "0.76rem" }}
            placeholder="Filter nodes / relations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <select
            aria-label="Filter relationship assertion type"
            className="select"
            style={{ width: "auto", padding: "0.3rem 0.55rem", fontSize: "0.76rem" }}
            value={assertionFilter}
            onChange={(e) => setAssertionFilter(e.target.value as "all" | "observed" | "inferred")}
          >
            <option value="all">All assertions ({edges.length})</option>
            <option value="observed">Observed only</option>
            <option value="inferred">Inferred hypotheses only</option>
          </select>
          {selectedLabel && (
            <button
              type="button"
              className={`btn btn-sm ${focusMode ? "btn-primary" : ""}`}
              onClick={() => setFocusMode((f) => !f)}
            >
              Focus Mode: {focusMode ? "ON" : "OFF"}
            </button>
          )}
        </div>

        <div style={{ display: "flex", gap: "0.35rem", alignItems: "center" }}>
          <span className="badge badge-verified">Observed: solid</span>
          <span className="badge badge-experimental">Inferred: dashed</span>
          <button type="button" className="btn btn-sm" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}>
            -
          </button>
          <button type="button" className="btn btn-sm" aria-label="Reset zoom" onClick={() => setZoom(1)}>
            {Math.round(zoom * 100)}%
          </button>
          <button type="button" className="btn btn-sm" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}>
            +
          </button>
        </div>
      </div>

      <div className="graph-canvas-wrap">
        <svg
          width={svgWidth * zoom}
          height={svgHeight * zoom}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="img"
          aria-label="Entity Intelligence Relationship Graph"
        >
          <defs>
            <marker id="fnArrowObserved" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--evidence)" />
            </marker>
            <marker id="fnArrowInferred" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--ai)" />
            </marker>
          </defs>

          {filteredEdges.map((e) => {
            const p1 = sourcePos.get(e.source_label);
            const p2 = targetPos.get(e.target_label);
            if (!p1 || !p2) return null;
            const highlighted = !selectedLabel || e.source_label === selectedLabel || e.target_label === selectedLabel;
            const key = `${e.source_label}::${e.target_label}`;
            const totalForPair = pairOffsetMap.counts.get(key) ?? 1;
            const idxForPair = pairOffsetMap.offsets.get(e.id) ?? 0;
            const spread = (idxForPair - (totalForPair - 1) / 2) * 28;
            const mx = (p1.x + p2.x) / 2;
            const my = (p1.y + p2.y) / 2 + spread;
            const isObserved = e.assertion_type === "observed";
            return (
              <g key={e.id} opacity={highlighted ? 1 : 0.2}>
                <path
                  d={`M ${p1.x + 130} ${p1.y} Q ${mx} ${my} ${p2.x - 130} ${p2.y}`}
                  fill="none"
                  stroke={isObserved ? "var(--evidence)" : "var(--ai)"}
                  strokeWidth="1.65"
                  strokeDasharray={isObserved ? undefined : "5 4"}
                  markerEnd={isObserved ? "url(#fnArrowObserved)" : "url(#fnArrowInferred)"}
                />
                <rect
                  x={mx - 64}
                  y={my - 11}
                  width="128"
                  height="20"
                  rx="4"
                  fill="var(--surface)"
                  stroke="var(--border)"
                />
                <text
                  x={mx}
                  y={my + 3}
                  textAnchor="middle"
                  fill="var(--text-secondary)"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                >
                  {e.relation.slice(0, 19)}
                </text>
              </g>
            );
          })}

          {sources.map((s) => {
            const pos = sourcePos.get(s);
            if (!pos) return null;
            const active = selectedLabel === s;
            return (
              <g
                key={`src-${s}`}
                style={{ cursor: "pointer" }}
                onClick={() => setSelectedLabel(active ? null : s)}
              >
                <rect
                  x={pos.x - 130}
                  y={pos.y - 19}
                  width="260"
                  height="38"
                  rx="6"
                  fill="var(--surface)"
                  stroke={active ? "var(--evidence)" : "var(--border)"}
                  strokeWidth={active ? "2" : "1.2"}
                />
                <circle cx={pos.x - 114} cy={pos.y} r="4.5" fill="var(--evidence)" />
                <text x={pos.x - 102} y={pos.y + 4} fill="var(--text)" fontSize="11" fontFamily="var(--font-mono)">
                  {s.length > 29 ? `${s.slice(0, 12)}...${s.slice(-14)}` : s}
                </text>
              </g>
            );
          })}

          {targets.map((t) => {
            const pos = targetPos.get(t);
            if (!pos) return null;
            const active = selectedLabel === t;
            return (
              <g
                key={`tgt-${t}`}
                style={{ cursor: "pointer" }}
                onClick={() => setSelectedLabel(active ? null : t)}
              >
                <rect
                  x={pos.x - 130}
                  y={pos.y - 19}
                  width="260"
                  height="38"
                  rx="6"
                  fill="var(--surface)"
                  stroke={active ? "var(--analysis)" : "var(--border)"}
                  strokeWidth={active ? "2" : "1.2"}
                />
                <circle cx={pos.x - 114} cy={pos.y} r="4.5" fill="var(--analysis)" />
                <text x={pos.x - 102} y={pos.y + 4} fill="var(--text)" fontSize="11" fontFamily="var(--font-mono)">
                  {t.length > 29 ? `${t.slice(0, 26)}...` : t}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {selectedLabel && (
        <div
          className="card"
          style={{
            background: "var(--bg)",
            borderColor: "var(--evidence)",
            marginBottom: "0.9rem",
            padding: "0.75rem 0.9rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
              <strong>Node Inspector:</strong>
              <span className="mono">{selectedLabel}</span>
              {selectedNodeMeta && <StatusBadge tone="info" showIcon={false}>{selectedNodeMeta.entity_type}</StatusBadge>}
              <span className="badge">{selectedEdges.length} connected edge(s)</span>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setSelectedLabel(null);
                setFocusMode(false);
              }}
            >
              Clear Selection
            </button>
          </div>
          {selectedEdges.length > 0 && (
            <div style={{ marginTop: "0.5rem", display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              {selectedEdges.slice(0, 6).map((e) => (
                <CopyHashChip key={e.id} label={e.relation} value={e.artefact_id} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
