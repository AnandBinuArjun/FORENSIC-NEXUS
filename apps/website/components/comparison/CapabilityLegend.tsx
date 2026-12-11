import { STATUS_META, type CapabilityStatus } from "@/lib/comparison/types";

const ORDER: CapabilityStatus[] = [
  "NATIVE_SUPPORTED",
  "EXTERNAL_INTEGRATION",
  "PARTIALLY_SUPPORTED",
  "EXPERIMENTAL",
  "IMPLEMENTED_UNVALIDATED",
  "PLANNED",
  "NOT_SUPPORTED",
  "UNKNOWN",
  "NOT_APPLICABLE",
];

export function CapabilityLegend() {
  return (
    <div className="editorial-box" style={{ marginBottom: "1.5rem" }}>
      <p className="eyebrow" style={{ marginBottom: "0.65rem" }}>
        Capability Status Legend (Non-Colour-Only Indicators)
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}>
        {ORDER.map((status) => {
          const meta = STATUS_META[status];
          return (
            <span key={status} className={`badge ${meta.badgeClass}`}>
              <span aria-hidden="true">{meta.symbol}</span>
              <span>{meta.label}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
