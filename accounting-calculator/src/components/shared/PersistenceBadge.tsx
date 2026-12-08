"use client";

import {
  Database,
  HardDrive,
  Loader2,
  RefreshCw,
  TriangleAlert,
} from "lucide-react";
import { useScenarioStore } from "@/components/providers/ScenarioProvider";

const STYLES = {
  checking: {
    cls: "border-slate-200 bg-slate-50 text-slate-600",
    label: "Checking…",
  },
  neon: {
    cls: "border-emerald-200 bg-emerald-50 text-emerald-800",
    label: "Neon connected",
  },
  local: {
    cls: "border-amber-200 bg-amber-50 text-amber-900",
    label: "Local storage",
  },
  error: {
    cls: "border-red-200 bg-red-50 text-red-800",
    label: "DB error · local",
  },
} as const;

export function PersistenceBadge() {
  const { mode, detail, recheck } = useScenarioStore();
  const style = STYLES[mode];
  const Icon =
    mode === "checking"
      ? Loader2
      : mode === "neon"
        ? Database
        : mode === "local"
          ? HardDrive
          : TriangleAlert;
  return (
    <button
      type="button"
      onClick={recheck}
      title={`${detail} Click to re-check.`}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${style.cls}`}
    >
      <Icon
        className={`h-3.5 w-3.5 ${mode === "checking" ? "animate-spin" : ""}`}
        aria-hidden
      />
      <span>{style.label}</span>
      <RefreshCw className="h-3 w-3 opacity-50" aria-hidden />
      <span className="sr-only">{detail}</span>
    </button>
  );
}
