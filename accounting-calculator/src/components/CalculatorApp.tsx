"use client";

import {
  Banknote,
  Calculator,
  CalendarClock,
  Landmark,
  LineChart,
  Repeat,
  TrendingDown,
  type LucideIcon,
} from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import {
  SettingsProvider,
  useSettings,
} from "@/components/providers/SettingsProvider";
import { ScenarioProvider } from "@/components/providers/ScenarioProvider";
import { PersistenceBadge } from "@/components/shared/PersistenceBadge";
import { AnnuityTab } from "@/components/tabs/AnnuityTab";
import { BondAmortizationTab } from "@/components/tabs/BondAmortizationTab";
import { DepreciationTab } from "@/components/tabs/DepreciationTab";
import { LoanAmortizationTab } from "@/components/tabs/LoanAmortizationTab";
import { LumpSumTab } from "@/components/tabs/LumpSumTab";
import { NpvIrrTab } from "@/components/tabs/NpvIrrTab";
import {
  MODULE_LABELS,
  MODULE_TYPES,
  type ModuleType,
} from "@/types/accounting";
import type { RateDecimals } from "@/utils/formatters";

const TABS: Record<
  ModuleType,
  { icon: LucideIcon; Component: () => React.JSX.Element }
> = {
  "lump-sum": { icon: CalendarClock, Component: LumpSumTab },
  annuity: { icon: Repeat, Component: AnnuityTab },
  loan: { icon: Banknote, Component: LoanAmortizationTab },
  depreciation: { icon: TrendingDown, Component: DepreciationTab },
  "npv-irr": { icon: LineChart, Component: NpvIrrTab },
  bond: { icon: Landmark, Component: BondAmortizationTab },
};

function readHash(): ModuleType {
  const hash = window.location.hash.replace("#", "");
  return (MODULE_TYPES as readonly string[]).includes(hash)
    ? (hash as ModuleType)
    : "lump-sum";
}

function subscribeHash(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

function PrecisionPicker() {
  const { rateDecimals, setRateDecimals } = useSettings();
  return (
    <label className="flex items-center gap-2 text-xs text-slate-600">
      Rate/factor precision
      <select
        className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
        value={rateDecimals}
        onChange={(e) =>
          setRateDecimals(Number(e.target.value) as RateDecimals)
        }
      >
        {[4, 5, 6].map((d) => (
          <option key={d} value={d}>
            {d} decimals
          </option>
        ))}
      </select>
    </label>
  );
}

function Shell() {
  // The URL hash is the source of truth for the active tab (shareable, back-button friendly).
  const hashTab = useSyncExternalStore(
    subscribeHash,
    readHash,
    () => "lump-sum" as ModuleType,
  );
  const [visited, setVisited] = useState<ReadonlySet<ModuleType>>(
    () => new Set(["lump-sum"]),
  );
  if (!visited.has(hashTab)) setVisited(new Set([...visited, hashTab]));

  const select = (tab: ModuleType) => {
    window.history.pushState(null, "", `#${tab}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };

  return (
    <div className="min-h-screen">
      <header className="z-30 border-b sm:sticky sm:top-0 border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-3 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-blue-600 p-1.5 text-white">
              <Calculator className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <h1 className="text-base font-semibold leading-tight text-slate-900">
                Accounting &amp; TVM Calculator
              </h1>
              <p className="text-xs text-slate-500">
                Time value of money · amortization · depreciation · capital
                budgeting
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <PrecisionPicker />
            <PersistenceBadge />
          </div>
        </div>
        <nav
          aria-label="Calculators"
          className="mx-auto max-w-7xl overflow-x-auto px-4 sm:px-6"
        >
          <div role="tablist" className="flex min-w-max gap-1 pt-3">
            {MODULE_TYPES.map((tab) => {
              const Icon = TABS[tab].icon;
              const active = tab === hashTab;
              return (
                <button
                  key={tab}
                  id={`tab-${tab}`}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  aria-controls={`panel-${tab}`}
                  onClick={() => select(tab)}
                  className={`flex items-center gap-1.5 border-b-2 px-3 pb-2.5 pt-1 text-sm font-medium transition ${
                    active
                      ? "border-blue-600 text-blue-700"
                      : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  {MODULE_LABELS[tab]}
                </button>
              );
            })}
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {MODULE_TYPES.map((tab) => {
          // Mount lazily, then keep mounted so inputs survive tab switches.
          if (!visited.has(tab) && tab !== hashTab) return null;
          const { Component } = TABS[tab];
          return (
            <section
              key={tab}
              id={`panel-${tab}`}
              role="tabpanel"
              aria-labelledby={`tab-${tab}`}
              hidden={tab !== hashTab}
            >
              <Component />
            </section>
          );
        })}
      </main>
      <footer className="mx-auto max-w-7xl px-4 pb-8 text-xs text-slate-500 sm:px-6">
        All calculations run locally in double precision; values are rounded
        only for display. Educational tool — verify results before relying on
        them for tax or financial reporting.
      </footer>
    </div>
  );
}

export function CalculatorApp() {
  return (
    <SettingsProvider>
      <ScenarioProvider>
        <Shell />
      </ScenarioProvider>
    </SettingsProvider>
  );
}
