"use client";

import { useCallback, useState } from "react";
import type {
  ModuleInputs,
  ModuleType,
  SavedCalculation,
} from "@/types/accounting";
import { DEFAULT_INPUTS, SAMPLE_INPUTS, cloneInputs } from "@/lib/samples";

export interface CalculatorState<M extends ModuleType> {
  moduleType: M;
  inputs: ModuleInputs[M];
  set: <K extends keyof ModuleInputs[M]>(
    key: K,
    value: ModuleInputs[M][K],
  ) => void;
  replace: (inputs: ModuleInputs[M]) => void;
  loadSample: () => void;
  reset: () => void;
  /** Scenario currently loaded from storage (enables "Update"). */
  activeScenario: SavedCalculation<M> | null;
  setActiveScenario: (s: SavedCalculation<M> | null) => void;
  loadScenario: (s: SavedCalculation<M>) => void;
}

export function useCalculator<M extends ModuleType>(
  moduleType: M,
): CalculatorState<M> {
  const [inputs, setInputs] = useState<ModuleInputs[M]>(() =>
    cloneInputs<M>(SAMPLE_INPUTS[moduleType] as ModuleInputs[M]),
  );
  const [activeScenario, setActiveScenario] =
    useState<SavedCalculation<M> | null>(null);

  const set = useCallback(
    <K extends keyof ModuleInputs[M]>(key: K, value: ModuleInputs[M][K]) =>
      setInputs((prev) => ({ ...prev, [key]: value })),
    [],
  );

  const loadScenario = useCallback(
    (s: SavedCalculation<M>) => {
      // Merge onto defaults so older saved payloads missing new fields still load.
      setInputs({
        ...cloneInputs<M>(DEFAULT_INPUTS[moduleType] as ModuleInputs[M]),
        ...cloneInputs<M>(s.inputs),
      });
      setActiveScenario(s);
    },
    [moduleType],
  );

  return {
    moduleType,
    inputs,
    set,
    replace: setInputs,
    loadSample: () => {
      setInputs(cloneInputs<M>(SAMPLE_INPUTS[moduleType] as ModuleInputs[M]));
      setActiveScenario(null);
    },
    reset: () => {
      setInputs(cloneInputs<M>(DEFAULT_INPUTS[moduleType] as ModuleInputs[M]));
      setActiveScenario(null);
    },
    activeScenario,
    setActiveScenario,
    loadScenario,
  };
}
