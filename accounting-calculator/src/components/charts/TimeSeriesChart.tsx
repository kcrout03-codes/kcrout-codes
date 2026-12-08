"use client";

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
import { formatCurrency } from "@/utils/formatters";
import {
  ChartTooltip,
  ClientOnly,
  Legend,
  axisProps,
  compactCurrency,
  SERIES,
} from "./chartKit";

export interface SeriesSpec {
  key: string;
  label: string;
  color: string;
  dashed?: boolean;
}

/**
 * Generic one-axis line chart over a numeric x (period / year / rate).
 * Used by the lump-sum, annuity, loan, depreciation and NPV tabs.
 */
export function TimeSeriesChart({
  data,
  xKey,
  series,
  xLabel,
  xFormatter = (v) => String(v),
  yFormatter = compactCurrency,
  valueFormatter = (v) => formatCurrency(v),
  referenceY,
  referenceX,
  referenceXLabel,
  height = 280,
  curve = "linear",
  ariaLabel,
}: {
  data: object[];
  xKey: string;
  series: SeriesSpec[];
  xLabel: string;
  xFormatter?: (v: number) => string;
  yFormatter?: (v: number) => string;
  valueFormatter?: (v: number) => string;
  referenceY?: number;
  referenceX?: number | null;
  referenceXLabel?: string;
  height?: number;
  /** "monotone" for continuous functions; "linear" for discrete periods. */
  curve?: "linear" | "monotone";
  ariaLabel: string;
}) {
  return (
    <figure className="space-y-2" aria-label={ariaLabel}>
      {series.length > 1 && <Legend items={series} />}
      <ClientOnly height={height}>
        <ResponsiveContainer width="100%" height={height}>
          <LineChart
            data={data}
            margin={{
              top: referenceXLabel ? 22 : 8,
              right: 16,
              bottom: 18,
              left: 4,
            }}
          >
            <CartesianGrid stroke={SERIES.grid} vertical={false} />
            <XAxis
              dataKey={xKey}
              type="number"
              domain={["dataMin", "dataMax"]}
              tickFormatter={xFormatter}
              label={{
                value: xLabel,
                position: "insideBottom",
                offset: -10,
                fontSize: 11,
                fill: "#666",
              }}
              {...axisProps}
            />
            <YAxis tickFormatter={yFormatter} width={64} {...axisProps} />
            {referenceY !== undefined && (
              <ReferenceLine
                y={referenceY}
                stroke={SERIES.ref}
                strokeDasharray="4 3"
              />
            )}
            {referenceX !== undefined && referenceX !== null && (
              <ReferenceLine
                x={referenceX}
                stroke={SERIES.ref}
                strokeDasharray="4 3"
                label={{
                  value: referenceXLabel,
                  position: "top",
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
                  labelFormatter={(l) => `${xLabel} ${xFormatter(Number(l))}`}
                  valueFormatter={valueFormatter}
                />
              )}
            />
            {series.map((s) => (
              <Line
                key={s.key}
                type={curve}
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2}
                strokeDasharray={s.dashed ? "5 4" : undefined}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </ClientOnly>
    </figure>
  );
}
