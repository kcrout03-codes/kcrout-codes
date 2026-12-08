/**
 * Display formatting and CSV helpers. Formatting happens only at the edge —
 * calculations never round intermediate values.
 */

export type RateDecimals = 4 | 5 | 6;

const currencyFormatters = new Map<number, Intl.NumberFormat>();

export function formatCurrency(
  value: number | null | undefined,
  decimals = 2,
): string {
  if (value === null || value === undefined || !Number.isFinite(value))
    return "—";
  let fmt = currencyFormatters.get(decimals);
  if (!fmt) {
    fmt = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    currencyFormatters.set(decimals, fmt);
  }
  // Avoid "-$0.00" for values that round to zero.
  const rounded = Math.abs(value) < 0.5 * Math.pow(10, -decimals) ? 0 : value;
  return fmt.format(rounded);
}

/** 0.0525 → "5.2500%" (decimals default 4 for rates). */
export function formatPercent(
  rate: number | null | undefined,
  decimals: number = 4,
): string {
  if (rate === null || rate === undefined || !Number.isFinite(rate)) return "—";
  return `${(rate * 100).toFixed(decimals)}%`;
}

/** Factor / plain number with fixed decimals and thousands separators. */
export function formatNumber(
  value: number | null | undefined,
  decimals = 4,
): string {
  if (value === null || value === undefined || !Number.isFinite(value))
    return "—";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** Strips float noise for editable inputs: 7.000000000000001 → "7". */
export function cleanNumber(value: number): string {
  if (!Number.isFinite(value)) return "";
  return String(Number(value.toPrecision(12)));
}

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

export interface CsvColumn<T> {
  header: string;
  value: (row: T) => string | number | null | undefined;
}

export function escapeCsvCell(
  cell: string | number | null | undefined,
): string {
  if (cell === null || cell === undefined) return "";
  if (typeof cell === "number")
    return Number.isFinite(cell) ? String(cell) : "";
  const needsQuotes = /[",\r\n]/.test(cell) || /^\s|\s$/.test(cell);
  const escaped = cell.replace(/"/g, '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}

/** Numbers are written at full precision so spreadsheets can re-use them. */
export function toCsv<T>(
  rows: readonly T[],
  columns: readonly CsvColumn<T>[],
): string {
  const header = columns.map((c) => escapeCsvCell(c.header)).join(",");
  const body = rows.map((row) =>
    columns.map((c) => escapeCsvCell(c.value(row))).join(","),
  );
  return [header, ...body].join("\r\n");
}

/** Browser-only: triggers a download of the CSV text. */
export function downloadCsv(filename: string, csv: string): void {
  if (typeof window === "undefined") return;
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "export"
  );
}
