"use client";

import { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { BondComparisonRow, BondViewMode } from "@/types/accounting";
import { formatCurrency } from "@/utils/formatters";
import {
  ChartTooltip,
  ClientOnly,
  Legend,
  SERIES,
  axisProps,
  compactCurrency,
} from "./chartKit";

type Metric = "carrying" | "interest";

const HEIGHT = 320;

/**
 * Effective-interest vs straight-line carrying value (or periodic interest
 * expense) across periods 0..N, with a reference line at face value.
 */
export function BondComparisonChart({
  rows,
  faceValue,
  viewMode,
}: {
  rows: BondComparisonRow[];
  faceValue: number;
  viewMode: BondViewMode;
}) {
  const [metric, setMetric] = useState<Metric>("carrying");
  const showEffective = viewMode !== "straight-line";
  const showStraight = viewMode !== "effective";

  const data =
    metric === "carrying"
      ? rows.map((r) => ({
          period: r.period,
          ei: r.effectiveCarryingValue,
          sl: r.straightLineCarryingValue,
        }))
      : rows
          .slice(1)
          .map((r) => ({
            period: r.period,
            ei: r.effectiveInterest,
            sl: r.straightLineInterest,
          }));

  const legend = [
    ...(showEffective
      ? [{ label: "Effective interest", color: SERIES.s1 }]
      : []),
    ...(showStraight ? [{ label: "Straight-line", color: SERIES.s2 }] : []),
    ...(metric === "carrying"
      ? [{ label: "Face / par value", color: SERIES.ref, dashed: true }]
      : []),
  ];

  return (
    <figure
      className="space-y-3"
      aria-label="Bond amortization comparison chart"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Legend items={legend} />
        <div
          role="radiogroup"
          aria-label="Chart metric"
          className="flex rounded-md border border-slate-300 bg-slate-100 p-0.5 text-xs"
        >
          {(
            [
              ["carrying", "Carrying Value ($)"],
              ["interest", "Periodic Interest Expense ($)"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={metric === value}
              onClick={() => setMetric(value)}
              className={`rounded px-2.5 py-1 font-medium ${
                metric === value
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <ClientOnly height={HEIGHT}>
        <ResponsiveContainer width="100%" height={HEIGHT}>
          <LineChart
            data={data}
            margin={{ top: 8, right: 16, bottom: 18, left: 4 }}
          >
            <CartesianGrid stroke={SERIES.grid} vertical={false} />
            <XAxis
              dataKey="period"
              type="number"
              domain={["dataMin", "dataMax"]}
              allowDecimals={false}
              label={{
                value: "Period",
                position: "insideBottom",
                offset: -10,
                fontSize: 11,
                fill: "#666",
              }}
              {...axisProps}
            />
            <YAxis
              tickFormatter={compactCurrency}
              width={68}
              domain={["auto", "auto"]}
              {...axisProps}
            />
            {metric === "carrying" && (
              <ReferenceLine
                y={faceValue}
                stroke={SERIES.ref}
                strokeDasharray="4 3"
                ifOverflow="extendDomain"
                label={{
                  value: `Face ${compactCurrency(faceValue)}`,
                  position: "insideTopLeft",
                  fontSize: 11,
                  fill: "#444",
                }}
              />
            )}
            <Tooltip
              cursor={{ stroke: "#bdbdbd", strokeWidth: 1 }}
              content={(props) => (
                <ChartTooltip
                  active={props.active}
                  payload={props.payload as never}
                  label={props.label as number}
                  labelFormatter={(l) => `Period ${l}`}
                  valueFormatter={(v) => formatCurrency(v)}
                />
              )}
            />
            {showEffective && (
              <Line
                type="linear"
                dataKey="ei"
                name="Effective interest"
                stroke={SERIES.s1}
                strokeWidth={2}
                dot={
                  data.length <= 40
                    ? { r: 2.5, strokeWidth: 0, fill: SERIES.s1 }
                    : false
                }
                activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
                isAnimationActive={false}
              />
            )}
            {showStraight && (
              <Line
                type="linear"
                dataKey="sl"
                name="Straight-line"
                stroke={SERIES.s2}
                strokeWidth={2}
                dot={
                  data.length <= 40
                    ? { r: 2.5, strokeWidth: 0, fill: SERIES.s2 }
                    : false
                }
                activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
                isAnimationActive={false}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </ClientOnly>
    </figure>
  );
}
