"use client";

import { useId, useState, type ReactNode } from "react";
import { cleanNumber } from "@/utils/formatters";

const inputClass =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular shadow-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100";

function Label({
  htmlFor,
  children,
  hint,
}: {
  htmlFor: string;
  children: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div className="mb-1 flex items-baseline justify-between gap-2">
      <label htmlFor={htmlFor} className="text-xs font-medium text-slate-700">
        {children}
      </label>
      {hint && <span className="text-[11px] text-slate-500">{hint}</span>}
    </div>
  );
}

function parseNumber(text: string, scale: number): number {
  const cleaned = text.replace(/[,$%\s]/g, "");
  if (cleaned === "" || cleaned === "-" || cleaned === "." || cleaned === "-.")
    return NaN;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n / scale : NaN;
}

function display(value: number, scale: number): string {
  return Number.isFinite(value) ? cleanNumber(value * scale) : "";
}

export interface NumberFieldProps {
  label: string;
  /** NaN represents an empty field. */
  value: number;
  onChange: (value: number) => void;
  /** Display multiplier — 100 for percentage fields holding decimals. */
  scale?: number;
  prefix?: string;
  suffix?: string;
  hint?: ReactNode;
  placeholder?: string;
  disabled?: boolean;
}

/**
 * Free-typing numeric input. Keeps the user's text while it parses to the
 * same value, and re-syncs when the value changes externally (sample/reset/load).
 */
export function NumberField({
  label,
  value,
  onChange,
  scale = 1,
  prefix,
  suffix,
  hint,
  placeholder,
  disabled,
}: NumberFieldProps) {
  const id = useId();
  const [text, setText] = useState(() => display(value, scale));
  const [synced, setSynced] = useState(value);

  // Derived-state sync (React-recommended pattern; no effect needed).
  if (!Object.is(synced, value)) {
    setSynced(value);
    if (!Object.is(parseNumber(text, scale), value))
      setText(display(value, scale));
  }

  return (
    <div>
      <Label htmlFor={id} hint={hint}>
        {label}
      </Label>
      <div className="relative">
        {prefix && (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-500">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          className={`${inputClass} ${prefix ? "pl-7" : ""} ${suffix ? "pr-10" : ""}`}
          value={text}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(e) => {
            const next = e.target.value;
            const parsed = parseNumber(next, scale);
            setText(next);
            setSynced(parsed);
            onChange(parsed);
          }}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-500">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

export function PercentField(
  props: Omit<NumberFieldProps, "scale" | "suffix">,
) {
  return <NumberField {...props} scale={100} suffix="%" />;
}

export function CurrencyField(props: Omit<NumberFieldProps, "prefix">) {
  return <NumberField {...props} prefix="$" />;
}

export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
}

export function SelectField<T extends string | number>({
  label,
  value,
  options,
  onChange,
  hint,
}: {
  label: string;
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  hint?: ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <Label htmlFor={id} hint={hint}>
        {label}
      </Label>
      <select
        id={id}
        className={inputClass}
        value={String(value)}
        onChange={(e) => {
          const match = options.find((o) => String(o.value) === e.target.value);
          if (match) onChange(match.value);
        }}
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <div>
      <div className="mb-1 text-xs font-medium text-slate-700">{label}</div>
      <div
        role="radiogroup"
        aria-label={label}
        className="flex rounded-md border border-slate-300 bg-slate-100 p-0.5"
      >
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(o.value)}
              className={`flex-1 rounded px-2 py-1.5 text-xs font-medium transition ${
                active
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
  description,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  description?: string;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 rounded-full transition ${
          checked ? "bg-blue-600" : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${
            checked ? "left-[18px]" : "left-0.5"
          }`}
        />
      </button>
      <label htmlFor={id} className="cursor-pointer text-sm">
        <span className="font-medium text-slate-800">{label}</span>
        {description && (
          <span className="block text-xs text-slate-500">{description}</span>
        )}
      </label>
    </div>
  );
}
