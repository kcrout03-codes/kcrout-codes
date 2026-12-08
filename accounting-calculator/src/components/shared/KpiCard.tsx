import type { ReactNode } from "react";

export function KpiCard({
  label,
  value,
  sublabel,
  emphasis = false,
}: {
  label: string;
  value: ReactNode;
  sublabel?: ReactNode;
  emphasis?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-4 shadow-sm ${
        emphasis ? "border-blue-200 bg-blue-50/60" : "border-slate-200 bg-white"
      }`}
    >
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className="mt-1 text-xl font-semibold text-slate-900 tabular sm:text-2xl">
        {value}
      </div>
      {sublabel && (
        <div className="mt-1 text-xs text-slate-500">{sublabel}</div>
      )}
    </div>
  );
}

export function KpiGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {children}
    </div>
  );
}
