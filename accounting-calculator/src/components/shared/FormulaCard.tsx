import { Sigma } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "./Card";

export interface FormulaStep {
  label: string;
  formula?: string;
  substitution?: string;
  result?: ReactNode;
}

export function FormulaCard({
  title = "Formula breakdown",
  steps,
  footnote,
}: {
  title?: string;
  steps: FormulaStep[];
  footnote?: ReactNode;
}) {
  return (
    <Card
      title={title}
      icon={<Sigma className="h-4 w-4 text-slate-500" aria-hidden />}
    >
      <ol className="space-y-3">
        {steps.map((step, i) => (
          <li
            key={i}
            className="grid gap-1 sm:grid-cols-[180px_1fr_auto] sm:items-baseline sm:gap-4"
          >
            <span className="text-xs font-medium text-slate-600">
              {i + 1}. {step.label}
            </span>
            <span className="font-mono text-xs text-slate-700">
              {step.formula && <span className="block">{step.formula}</span>}
              {step.substitution && (
                <span className="block text-slate-500">
                  {step.substitution}
                </span>
              )}
            </span>
            {step.result !== undefined && (
              <span className="font-mono text-sm font-semibold text-slate-900 tabular sm:text-right">
                {step.result}
              </span>
            )}
          </li>
        ))}
      </ol>
      {footnote && (
        <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
          {footnote}
        </p>
      )}
    </Card>
  );
}
