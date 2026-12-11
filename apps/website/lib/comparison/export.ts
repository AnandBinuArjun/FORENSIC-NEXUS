import { getAssessment } from "./queries";
import { STATUS_META, type CapabilityRecord, type ProductRecord } from "./types";

/**
 * Neutralise spreadsheet formula injection (=, +, -, @, tab, CR) and quote CSV fields per RFC 4180.
 */
export function sanitiseCsvCell(value: string): string {
  let clean = value.replace(/\r?\n/g, " ").trim();
  if (/^[=+\-@\t\r]/.test(clean)) {
    clean = `'${clean}`;
  }
  if (clean.includes(",") || clean.includes('"')) {
    clean = `"${clean.replace(/"/g, '""')}"`;
  }
  return clean;
}

export function buildComparisonCsv(
  selectedProducts: ProductRecord[],
  capabilities: CapabilityRecord[]
): string {
  const header = [
    "Category",
    "Capability",
    ...selectedProducts.flatMap((p) => [`${p.name} Status`, `${p.name} Notes`]),
  ].map(sanitiseCsvCell);

  const lines = [header.join(",")];

  for (const cap of capabilities) {
    const row = [cap.category, cap.name];
    for (const prod of selectedProducts) {
      const cell = getAssessment(prod.id, cap.id);
      if (!cell) {
        row.push("Unknown", "Not assessed");
      } else {
        row.push(STATUS_META[cell.status].label, `${cell.explanation} [${cell.validation}]`);
      }
    }
    lines.push(row.map(sanitiseCsvCell).join(","));
  }

  return lines.join("\n") + "\n";
}
