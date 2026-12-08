"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { RateDecimals } from "@/utils/formatters";

interface Settings {
  /** Decimals for rates and factors (currency always shows 2). */
  rateDecimals: RateDecimals;
  setRateDecimals: (d: RateDecimals) => void;
}

const SettingsContext = createContext<Settings | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [rateDecimals, setRateDecimals] = useState<RateDecimals>(4);
  const value = useMemo(
    () => ({ rateDecimals, setRateDecimals }),
    [rateDecimals],
  );
  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): Settings {
  const ctx = useContext(SettingsContext);
  if (!ctx)
    throw new Error("useSettings must be used inside <SettingsProvider>");
  return ctx;
}
