"use client";

import { Database, FileDown, FlaskConical, RotateCcw } from "lucide-react";
import { useCallback, useState } from "react";
import type { CalculatorState } from "@/hooks/useCalculator";
import type { ModuleType } from "@/types/accounting";
import { ScenarioDrawer } from "./ScenarioDrawer";

const base =
  "inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium shadow-sm disabled:opacity-50";
const btn = `${base} border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
const primary = `${base} border-blue-600 bg-blue-600 text-white hover:bg-blue-700`;

export function TabToolbar<M extends ModuleType>({
  calc,
  onExportCsv,
  exportDisabled,
}: {
  calc: CalculatorState<M>;
  onExportCsv: () => void;
  exportDisabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={btn} onClick={calc.loadSample}>
          <FlaskConical className="h-4 w-4" aria-hidden /> Load sample
        </button>
        <button type="button" className={btn} onClick={calc.reset}>
          <RotateCcw className="h-4 w-4" aria-hidden /> Reset
        </button>
        <button
          type="button"
          className={btn}
          onClick={onExportCsv}
          disabled={exportDisabled}
        >
          <FileDown className="h-4 w-4" aria-hidden /> Export CSV
        </button>
        <button type="button" className={primary} onClick={() => setOpen(true)}>
          <Database className="h-4 w-4" aria-hidden /> Save / Load
        </button>
      </div>
      {calc.activeScenario && (
        <p className="text-xs text-slate-500">
          Loaded scenario:{" "}
          <span className="font-medium text-slate-700">
            {calc.activeScenario.title}
          </span>
        </p>
      )}
      {open && <ScenarioDrawer calc={calc} onClose={close} />}
    </>
  );
}
