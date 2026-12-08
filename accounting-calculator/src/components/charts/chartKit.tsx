"use client";

import { useSyncExternalStore, type ReactNode } from "react";

/** Reference-palette roles (see globals.css). Fixed order, never cycled. */
export const SERIES = {
  s1: "var(--series-1)",
  s2: "var(--series-2)",
  s3: "var(--series-3)",
  ref: "var(--chart-ref)",
  grid: "var(--chart-grid)",
  axis: "var(--chart-axis)",
} as const;

export const axisProps = {
  stroke: SERIES.axis,
  tick: { fontSize: 11, fill: "#666666" },
  tickLine: false,
  axisLine: { stroke: "#d4d4d4" },
} as const;

const subscribe = () => () => {};

/** Charts measure the DOM, so render them only on the client. */
export function ClientOnly({
  children,
  height,
}: {
  children: ReactNode;
  height: number;
}) {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return mounted ? <>{children}</> : <div style={{ height }} aria-hidden />;
}

export function compactCurrency(value: number): string {
  if (!Number.isFinite(value)) return "";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(abs >= 1e5 ? 0 : 1)}K`;
  return `${sign}$${abs.toFixed(0)}`;
}

export interface LegendItem {
  label: string;
  color: string;
  dashed?: boolean;
}

export function Legend({ items }: { items: LegendItem[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <svg width="18" height="8" aria-hidden>
            <line
              x1="1"
              x2="17"
              y1="4"
              y2="4"
              stroke={item.color}
              strokeWidth={item.dashed ? 1.5 : 2.5}
              strokeDasharray={item.dashed ? "4 3" : undefined}
              strokeLinecap="round"
            />
          </svg>
          {item.label}
        </li>
      ))}
    </ul>
  );
}

interface TooltipEntry {
  name?: string | number;
  value?: number | string | readonly (number | string)[];
  color?: string;
  dataKey?: string | number | ((obj: unknown) => unknown);
}

/** Shared tooltip body: text in text inks, a colored swatch carries identity. */
export function ChartTooltip({
  active,
  payload,
  label,
  labelFormatter,
  valueFormatter,
}: {
  active?: boolean;
  payload?: readonly TooltipEntry[];
  label?: string | number;
  labelFormatter: (label: string | number) => string;
  valueFormatter: (value: number) => string;
}) {
  if (!active || !payload?.length || label === undefined) return null;
  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <div className="mb-1 font-semibold text-slate-800">
        {labelFormatter(label)}
      </div>
      <ul className="space-y-0.5">
        {payload.map((entry) => (
          <li
            key={String(entry.name)}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ background: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-medium text-slate-900 tabular">
              {typeof entry.value === "number"
                ? valueFormatter(entry.value)
                : "—"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
