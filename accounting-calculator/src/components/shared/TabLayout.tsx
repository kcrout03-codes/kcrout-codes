import { SlidersHorizontal } from "lucide-react";
import type { ReactNode } from "react";

/** Two-column desktop layout: inputs left, results right; stacks on mobile. */
export function TabLayout({
  title,
  description,
  toolbar,
  inputs,
  children,
}: {
  title: string;
  description: ReactNode;
  toolbar: ReactNode;
  inputs: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)]">
      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <p className="mt-1 text-sm text-slate-600">{description}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden /> Inputs
          </div>
          <div className="space-y-4">{inputs}</div>
        </div>
        {toolbar}
      </aside>
      <div className="min-w-0 space-y-6">{children}</div>
    </div>
  );
}
