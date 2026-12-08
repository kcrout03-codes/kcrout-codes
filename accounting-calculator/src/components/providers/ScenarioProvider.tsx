"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { PersistenceMode } from "@/types/accounting";
import {
  NotConfiguredError,
  localBackend,
  neonBackend,
  type ScenarioBackend,
} from "@/lib/scenarioClient";

interface ScenarioContextValue {
  mode: PersistenceMode;
  detail: string;
  /** Backend for the current mode; falls back to localStorage automatically. */
  backend: ScenarioBackend;
  recheck: () => void;
}

const ScenarioContext = createContext<ScenarioContextValue | null>(null);

export function ScenarioProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<PersistenceMode>("checking");
  const [detail, setDetail] = useState("Checking database connection…");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/calculations?limit=1")
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as {
          persistence?: string;
          error?: string;
        };
        if (cancelled) return;
        if (res.ok && body.persistence === "neon") {
          setMode("neon");
          setDetail(
            "Connected to Neon Postgres — scenarios are saved to the database.",
          );
        } else if (res.ok) {
          setMode("local");
          setDetail(
            "DATABASE_URL is not configured — scenarios are saved in this browser (localStorage).",
          );
        } else {
          setMode("error");
          setDetail(
            `${body.error ?? "Database unavailable"} Falling back to browser storage.`,
          );
        }
      })
      .catch(() => {
        if (cancelled) return;
        setMode("error");
        setDetail(
          "API unreachable — scenarios are saved in this browser (localStorage).",
        );
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const recheck = useCallback(() => {
    setMode("checking");
    setDetail("Checking database connection…");
    setAttempt((a) => a + 1);
  }, []);

  const backend = useMemo<ScenarioBackend>(() => {
    if (mode !== "neon") return localBackend;
    // If the server loses its DATABASE_URL mid-session, degrade gracefully.
    const guard =
      <A extends unknown[], R>(fn: (...args: A) => Promise<R>) =>
      async (...args: A): Promise<R> => {
        try {
          return await fn(...args);
        } catch (err) {
          if (err instanceof NotConfiguredError) {
            setMode("local");
            setDetail(
              "DATABASE_URL is not configured — switched to browser storage.",
            );
          }
          throw err;
        }
      };
    return {
      list: guard(neonBackend.list),
      create: guard(neonBackend.create),
      update: guard(neonBackend.update),
      remove: guard(neonBackend.remove),
    };
  }, [mode]);

  const value = useMemo(
    () => ({ mode, detail, backend, recheck }),
    [mode, detail, backend, recheck],
  );
  return (
    <ScenarioContext.Provider value={value}>
      {children}
    </ScenarioContext.Provider>
  );
}

export function useScenarioStore(): ScenarioContextValue {
  const ctx = useContext(ScenarioContext);
  if (!ctx)
    throw new Error("useScenarioStore must be used inside <ScenarioProvider>");
  return ctx;
}
