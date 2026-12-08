"use client";

import {
  Copy,
  Download,
  FolderOpen,
  Loader2,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { useScenarioStore } from "@/components/providers/ScenarioProvider";
import { summarizeResults } from "@/lib/summaries";
import type { CalculatorState } from "@/hooks/useCalculator";
import {
  MODULE_LABELS,
  type ModuleType,
  type SavedCalculation,
} from "@/types/accounting";
import { downloadCsv, toCsv } from "@/utils/formatters";

function formatDate(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}

function defaultTitle(moduleType: ModuleType) {
  return `${MODULE_LABELS[moduleType]} — ${new Date().toLocaleDateString("en-US")}`;
}

/** Mounted only while open, so each opening starts fresh. */
export function ScenarioDrawer<M extends ModuleType>({
  calc,
  onClose,
}: {
  calc: CalculatorState<M>;
  onClose: () => void;
}) {
  const { backend, mode, detail } = useScenarioStore();
  const titleId = useId();
  const [version, setVersion] = useState(0);
  const [list, setList] = useState<{
    backend: unknown;
    version: number;
    items: SavedCalculation<M>[];
    error: string | null;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [title, setTitle] = useState(
    () => calc.activeScenario?.title ?? defaultTitle(calc.moduleType),
  );
  const [notes, setNotes] = useState(() => calc.activeScenario?.notes ?? "");

  // Fetch the list on mount, after each mutation (version) and on backend change.
  useEffect(() => {
    let cancelled = false;
    backend.list(calc.moduleType).then(
      (items) => {
        if (!cancelled)
          setList({
            backend,
            version,
            items: items as SavedCalculation<M>[],
            error: null,
          });
      },
      (err: unknown) => {
        if (!cancelled)
          setList({
            backend,
            version,
            items: [],
            error: err instanceof Error ? err.message : String(err),
          });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [backend, calc.moduleType, version]);

  const loading = !list || list.backend !== backend || list.version !== version;
  const items = list?.items ?? [];
  const listError = list?.error ?? null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const run = async (fn: () => Promise<void>, success: string) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await fn();
      setMessage(success);
      setVersion((v) => v + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const results = () => summarizeResults(calc.moduleType, calc.inputs);

  const saveNew = () =>
    run(async () => {
      const item = await backend.create({
        moduleType: calc.moduleType,
        title: title.trim() || defaultTitle(calc.moduleType),
        inputs: calc.inputs,
        results: results(),
        notes,
      });
      calc.setActiveScenario(item as SavedCalculation<M>);
    }, "Scenario saved.");

  const updateActive = () =>
    run(async () => {
      if (!calc.activeScenario) return;
      const item = await backend.update(calc.activeScenario.id, {
        title: title.trim() || calc.activeScenario.title,
        notes,
        inputs: calc.inputs,
        results: results(),
      });
      calc.setActiveScenario(item as SavedCalculation<M>);
    }, "Scenario updated.");

  const duplicate = (s: SavedCalculation<M>) =>
    run(async () => {
      await backend.create({
        moduleType: s.moduleType,
        title: `${s.title} (copy)`.slice(0, 200),
        inputs: s.inputs,
        results: s.results,
        notes: s.notes,
      });
    }, "Scenario duplicated.");

  const remove = (s: SavedCalculation<M>) => {
    if (!window.confirm(`Delete "${s.title}"? This cannot be undone.`)) return;
    void run(async () => {
      await backend.remove(s.id);
      if (calc.activeScenario?.id === s.id) calc.setActiveScenario(null);
    }, "Scenario deleted.");
  };

  const exportList = () => {
    const csv = toCsv(items, [
      { header: "ID", value: (s) => s.id },
      { header: "Module", value: (s) => s.moduleType },
      { header: "Title", value: (s) => s.title },
      { header: "Notes", value: (s) => s.notes },
      { header: "Inputs (JSON)", value: (s) => JSON.stringify(s.inputs) },
      { header: "Results (JSON)", value: (s) => JSON.stringify(s.results) },
      { header: "Created", value: (s) => s.createdAt },
      { header: "Updated", value: (s) => s.updatedAt },
    ]);
    downloadCsv(`${calc.moduleType}-saved-scenarios`, csv);
  };

  const target = mode === "neon" ? "Neon" : "this browser";

  // Portal to <body>: sticky ancestors would otherwise trap the overlay's z-index.
  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-slate-900/30"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex h-full w-full max-w-md flex-col bg-white shadow-xl"
      >
        <header className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-slate-900">
              Scenarios · {MODULE_LABELS[calc.moduleType]}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">{detail}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-3 border-b border-slate-200 px-5 py-4">
          <label className="block text-xs font-medium text-slate-700">
            Title
            <input
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              value={title}
              maxLength={200}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Notes
            <textarea
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              rows={2}
              value={notes}
              maxLength={5000}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={saveNew}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4" aria-hidden /> Save new to {target}
            </button>
            {calc.activeScenario && (
              <button
                type="button"
                disabled={busy}
                onClick={updateActive}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Update “{calc.activeScenario.title.slice(0, 24)}”
              </button>
            )}
          </div>
          {message && <p className="text-xs text-emerald-700">{message}</p>}
          {(error ?? listError) && (
            <p className="text-xs text-red-700">{error ?? listError}</p>
          )}
        </div>

        <div className="flex items-center justify-between px-5 pt-4">
          <h3 className="text-sm font-semibold text-slate-800">
            Saved ({items.length})
          </h3>
          <button
            type="button"
            onClick={exportList}
            disabled={items.length === 0}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" aria-hidden /> Export list CSV
          </button>
        </div>
        <ul className="flex-1 space-y-2 overflow-y-auto px-5 py-3">
          {loading && (
            <li className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading…
            </li>
          )}
          {!loading && items.length === 0 && (
            <li className="text-sm text-slate-500">
              No saved scenarios for this calculator yet.
            </li>
          )}
          {items.map((s) => (
            <li
              key={s.id}
              className={`rounded-lg border p-3 ${
                calc.activeScenario?.id === s.id
                  ? "border-blue-300 bg-blue-50/50"
                  : "border-slate-200"
              }`}
            >
              <div className="text-sm font-medium text-slate-900">
                {s.title}
              </div>
              <div className="text-[11px] text-slate-500">
                Updated {formatDate(s.updatedAt)}
              </div>
              {s.notes && (
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                  {s.notes}
                </p>
              )}
              <div className="mt-2 flex gap-3 text-xs font-medium">
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                  onClick={() => {
                    calc.loadScenario(s);
                    onClose();
                  }}
                >
                  <FolderOpen className="h-3.5 w-3.5" aria-hidden /> Load
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className="inline-flex items-center gap-1 text-slate-700 hover:underline"
                  onClick={() => duplicate(s)}
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden /> Duplicate
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className="inline-flex items-center gap-1 text-red-700 hover:underline"
                  onClick={() => remove(s)}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden /> Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
