import type { RouterOutputs } from "@/trpc/react";

/** A single column record as returned by `columns.list`. */
export type ColumnRow = RouterOutputs["columns"]["list"][number];

/** Format any column field value for display, with an em-dash fallback. */
export function formatValue(value: unknown, unit?: string): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") {
    return unit ? `${value} ${unit}` : String(value);
  }
  if (typeof value === "string") {
    if (value.trim().length === 0) return "—";
    return unit ? `${value} ${unit}` : value;
  }
  return "—";
}
