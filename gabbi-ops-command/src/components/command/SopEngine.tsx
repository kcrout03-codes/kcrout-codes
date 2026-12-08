"use client";

import { CalendarClock, CheckCircle2, ClipboardList, Lock, PlayCircle, Repeat, Timer, UserRound } from "lucide-react";
import { useMemo, useOptimistic, useState, useTransition, type FormEvent } from "react";
import { kickOffSopRun, toggleSopStep } from "@/app/command/actions";
import type { SopPlaybook, SopRun } from "@/db/schema";
import { ROLE_LABELS, shortDate } from "@/lib/format";
import { Badge, Button, Card, cx, EmptyState, inputClass, labelClass, Modal, ProgressBar } from "../ui";
import { useToast } from "./toast";
import type { DashboardData, Operator } from "./types";

const TRACKS = [
  { id: "all", label: "All SOPs" },
  { id: "onboarding", label: "Onboarding SOPs" },
  { id: "operational", label: "Operational SOPs" },
] as const;
type TrackFilter = (typeof TRACKS)[number]["id"];

const SUBJECT_HINTS: Record<string, string> = {
  "Employee & Clinical Staff Onboarding": "e.g. Dr. Jane Doe, MD — IL/WA",
  "Client, Partner & Patient Onboarding": "e.g. Bayview Women's Health",
  "Compliance, Legal & Risk Management": "e.g. INC-2026-015 or Vendor: Acme Fax",
  "Clinical Operations & Quality Assurance": "e.g. December '26 chart audit cycle",
  "Revenue Cycle Management (RCM) & Finance": "e.g. Week 49 claim batch — BCBS",
  "Customer Support & Account Management": "e.g. Lakeshore Q1 '27 QBR",
};

function GateIcon({ gate }: { gate: string }) {
  if (gate === "Hard Gate") return <Lock className="h-3 w-3" />;
  if (gate === "Recurring") return <Repeat className="h-3 w-3" />;
  return <Timer className="h-3 w-3" />;
}

function gateTone(gate: string) {
  return gate === "Hard Gate" ? "bad" : gate === "Recurring" ? "cloud" : "warn";
}

type ToggleAction = { runId: number; idx: number; checked: boolean };

export function SopEngine({ data, user, initialSop }: { data: DashboardData; user: Operator; initialSop: string | null }) {
  const [track, setTrack] = useState<TrackFilter>("all");
  const [category, setCategory] = useState<string | null>(null);
  const [selectedId, setSelectedIdState] = useState<number | null>(
    (data.playbooks.find((p) => p.code === initialSop) ?? data.playbooks[0])?.id ?? null,
  );
  const setSelectedId = (id: number) => {
    setSelectedIdState(id);
    const code = data.playbooks.find((p) => p.id === id)?.code;
    if (!code) return;
    const url = new URL(window.location.href);
    url.searchParams.set("tab", "sops");
    url.searchParams.set("sop", code);
    window.history.replaceState(null, "", url);
  };
  const [kickoffOpen, setKickoffOpen] = useState(false);
  const [highlightRun, setHighlightRun] = useState<number | null>(null);
  const [, startTransition] = useTransition();
  const toast = useToast();

  const [runs, applyToggle] = useOptimistic(data.runs, (state: SopRun[], a: ToggleAction) =>
    state.map((r) => {
      if (r.id !== a.runId) return r;
      const stepState = r.stepState.map((v, i) => (i === a.idx ? a.checked : v));
      return { ...r, stepState, status: stepState.every(Boolean) ? "completed" : "active" };
    }),
  );

  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const p of data.playbooks) if (!seen.has(p.category)) seen.set(p.category, p.track);
    return [...seen.entries()].map(([name, t]) => ({ name, track: t }));
  }, [data.playbooks]);

  const visibleCategories = categories.filter((c) => track === "all" || c.track === track);
  const playbooks = data.playbooks.filter(
    (p) => (track === "all" || p.track === track) && (!category || p.category === category),
  );
  const selected = data.playbooks.find((p) => p.id === selectedId) ?? playbooks[0] ?? null;
  const selectedRuns = selected ? runs.filter((r) => r.playbookId === selected.id) : [];

  const now = data.asOf;
  const activeRuns = runs.filter((r) => r.status === "active");
  const overdue = activeRuns.filter((r) => new Date(r.dueAt).getTime() < now);
  const runCount = (id: number) => runs.filter((r) => r.playbookId === id && r.status === "active").length;

  const onToggle = (run: SopRun, idx: number, checked: boolean) => {
    if (!user.canEdit) return;
    startTransition(async () => {
      applyToggle({ runId: run.id, idx, checked });
      const res = await toggleSopStep(run.id, idx, checked);
      if (!res.ok) toast("bad", res.error);
      else if (res.data.status === "completed" && run.status !== "completed") toast("ok", `SOP run complete: ${run.subjectLabel}`);
    });
  };

  const changeTrack = (t: TrackFilter) => {
    setTrack(t);
    setCategory(null);
    const first = data.playbooks.find((p) => t === "all" || p.track === t);
    if (first) setSelectedId(first.id);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">Onboarding & Operational SOPs</h2>
          <p className="text-xs text-ink-faint">
            {data.playbooks.length} playbooks · {activeRuns.length} active runs ·{" "}
            <span className={overdue.length ? "font-semibold text-bad" : ""}>{overdue.length} past SLA</span>
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-line bg-white p-1" role="tablist" aria-label="SOP track">
          {TRACKS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={track === t.id}
              onClick={() => changeTrack(t.id)}
              className={cx(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                track === t.id ? "bg-violet text-white shadow-sm" : "text-ink-soft hover:text-ink",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="SOP categories">
        <button
          onClick={() => setCategory(null)}
          aria-pressed={category === null}
          className={cx("rounded-full px-2.5 py-1 text-[11px] font-semibold", category === null ? "bg-cloud text-cloud-ink" : "bg-white text-ink-soft ring-1 ring-line hover:text-ink")}
        >
          All categories
        </button>
        {visibleCategories.map((c) => (
          <button
            key={c.name}
            onClick={() => {
              setCategory(c.name);
              const first = data.playbooks.find((p) => p.category === c.name);
              if (first) setSelectedId(first.id);
            }}
            aria-pressed={category === c.name}
            className={cx("rounded-full px-2.5 py-1 text-[11px] font-semibold", category === c.name ? "bg-cloud text-cloud-ink" : "bg-white text-ink-soft ring-1 ring-line hover:text-ink")}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(280px,380px)_1fr]">
        {/* Playbook list */}
        <Card className="lg:sticky lg:top-[120px] lg:max-h-[calc(100vh-140px)] lg:overflow-y-auto scrollbar-thin">
          {visibleCategories
            .filter((c) => !category || c.name === category)
            .map((c) => {
              const items = playbooks.filter((p) => p.category === c.name);
              if (!items.length) return null;
              return (
                <div key={c.name}>
                  <p className="sticky top-0 z-[1] border-b border-line bg-ivory px-4 py-2 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-faint">
                    {c.name}
                  </p>
                  <ul>
                    {items.map((p) => {
                      const active = runCount(p.id);
                      return (
                        <li key={p.id}>
                          <button
                            onClick={() => setSelectedId(p.id)}
                            aria-current={selected?.id === p.id}
                            className={cx(
                              "flex w-full items-start gap-3 border-b border-line px-4 py-2.5 text-left transition-colors",
                              selected?.id === p.id ? "bg-violet-soft/70" : "hover:bg-ivory",
                            )}
                          >
                            <span className={cx("mt-0.5 w-12 shrink-0 text-[10px] font-bold", selected?.id === p.id ? "text-violet" : "text-ink-faint")}>{p.code}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[13px] font-semibold leading-snug text-ink">{p.title}</span>
                              <span className="mt-1 flex flex-wrap items-center gap-1">
                                <Badge tone={gateTone(p.gateType)} className="px-1.5 py-0">
                                  <GateIcon gate={p.gateType} /> {p.gateType}
                                </Badge>
                                {active > 0 && <Badge tone="violet" className="px-1.5 py-0">{active} active</Badge>}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
        </Card>

        {/* Playbook detail */}
        {selected ? (
          <div className="space-y-4">
            <Card>
              <div className="border-b border-line p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-violet">
                      {selected.code} · {selected.track === "onboarding" ? "Onboarding" : "Operational"} · {selected.category}
                    </p>
                    <h3 className="mt-1 text-xl font-bold tracking-tight text-ink">{selected.title}</h3>
                    <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-ink-soft">{selected.description}</p>
                  </div>
                  <Button onClick={() => setKickoffOpen(true)} disabled={!user.canEdit} title={user.canEdit ? undefined : "Viewer accounts are read-only"}>
                    <PlayCircle className="h-4 w-4" /> Kick Off SOP Run
                  </Button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge tone={gateTone(selected.gateType)}>
                    <GateIcon gate={selected.gateType} /> {selected.slaLabel}
                  </Badge>
                  <Badge tone="cloud">
                    <UserRound className="h-3 w-3" /> Owner: {ROLE_LABELS[selected.ownerRole] ?? selected.ownerRole}
                  </Badge>
                  <Badge tone="neutral">{selected.steps.length} steps</Badge>
                </div>
              </div>
              <ol className="grid gap-x-6 gap-y-2 p-4 sm:p-5 md:grid-cols-2">
                {selected.steps.map((s, i) => (
                  <li key={i} className="flex gap-3 text-sm text-ink-soft">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-violet-soft text-[11px] font-bold text-violet">{i + 1}</span>
                    <span className="pt-0.5 leading-snug">{s}</span>
                  </li>
                ))}
              </ol>
            </Card>

            <div>
              <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
                <ClipboardList className="h-4 w-4 text-violet" /> Runs for {selected.code}
                <span className="text-xs font-normal text-ink-faint">({selectedRuns.length})</span>
              </h4>
              {selectedRuns.length === 0 ? (
                <EmptyState title="No runs yet for this SOP" body={user.canEdit ? "Kick off a run to start tracking step completion in Neon." : undefined} />
              ) : (
                <div className="grid gap-3 xl:grid-cols-2">
                  {selectedRuns.map((r) => (
                    <RunCard key={r.id} now={now} run={r} playbook={selected} canEdit={user.canEdit} highlight={r.id === highlightRun} onToggle={onToggle} />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <EmptyState title="Select an SOP" />
        )}
      </div>

      {selected && (
        <KickoffModal
          open={kickoffOpen}
          playbook={selected}
          onClose={() => setKickoffOpen(false)}
          onCreated={(run) => {
            setHighlightRun(run.id);
            toast("ok", `${selected.code} kicked off for "${run.subjectLabel}".`);
          }}
        />
      )}
    </div>
  );
}

function RunCard({ now, run, playbook, canEdit, highlight, onToggle }: {
  now: number;
  run: SopRun;
  playbook: SopPlaybook;
  canEdit: boolean;
  highlight: boolean;
  onToggle: (run: SopRun, idx: number, checked: boolean) => void;
}) {
  const done = run.stepState.filter(Boolean).length;
  const total = run.stepState.length;
  const completed = run.status === "completed";
  const overdue = !completed && new Date(run.dueAt).getTime() < now;
  return (
    <Card className={cx("p-4", highlight && "ring-2 ring-violet/40", overdue && "border-bad/40")}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">{run.subjectLabel}</p>
          <p className="mt-0.5 text-[11px] text-ink-faint">
            Initiated by <span className="font-semibold text-ink-soft">{run.initiatedByName}</span> · {shortDate(run.startedAt)}
          </p>
        </div>
        {completed ? (
          <Badge tone="ok" dot>Completed</Badge>
        ) : overdue ? (
          <Badge tone="bad" dot>Past SLA</Badge>
        ) : (
          <Badge tone="violet" dot>Active</Badge>
        )}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <ProgressBar value={(done / Math.max(total, 1)) * 100} tone={completed ? "ok" : overdue ? "bad" : "violet"} />
        <span className="w-12 text-right text-xs font-semibold text-ink">{done}/{total}</span>
      </div>
      <p className="mt-1 flex items-center gap-1 text-[11px] text-ink-faint">
        <CalendarClock className="h-3 w-3" />
        {completed && run.completedAt ? `Completed ${shortDate(run.completedAt)}` : `Due ${shortDate(run.dueAt)}`}
      </p>
      <ul className="mt-3 space-y-1">
        {playbook.steps.map((step, i) => {
          const checked = Boolean(run.stepState[i]);
          const id = `run-${run.id}-step-${i}`;
          return (
            <li key={i}>
              <label
                htmlFor={id}
                className={cx(
                  "flex items-start gap-2.5 rounded-md px-2 py-1.5 text-[13px] transition-colors",
                  canEdit ? "cursor-pointer hover:bg-ivory" : "cursor-default",
                  checked ? "text-ink-faint" : "text-ink",
                )}
              >
                <input
                  id={id}
                  type="checkbox"
                  checked={checked}
                  disabled={!canEdit}
                  onChange={(e) => onToggle(run, i, e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded accent-[#4c3fab]"
                />
                <span className={cx("leading-snug", checked && "line-through decoration-ink-faint/60")}>
                  <span className="mr-1 font-semibold text-ink-faint">{i + 1}.</span>
                  {step}
                </span>
                {checked && <CheckCircle2 className="ml-auto mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" aria-hidden />}
              </label>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function KickoffModal({ open, playbook, onClose, onCreated }: {
  open: boolean;
  playbook: SopPlaybook;
  onClose: () => void;
  onCreated: (run: SopRun) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const subject = String(new FormData(e.currentTarget).get("subject") ?? "");
    setError(null);
    startTransition(async () => {
      const res = await kickOffSopRun(playbook.id, subject);
      if (res.ok) {
        onCreated(res.data);
        onClose();
      } else setError(res.error);
    });
  };

  return (
    <Modal open={open} onClose={() => !pending && onClose()} title={`Kick off ${playbook.code} · ${playbook.title}`}>
      <form onSubmit={submit} className="space-y-3" key={playbook.id}>
        <div>
          <label htmlFor="subject" className={labelClass}>Subject (clinician, partner health system, or audit cycle)</label>
          <input id="subject" name="subject" autoFocus required minLength={2} maxLength={160} className={inputClass} placeholder={SUBJECT_HINTS[playbook.category] ?? "Subject"} />
        </div>
        <p className="text-[11px] text-ink-faint">
          {playbook.steps.length} steps · SLA: {playbook.slaLabel}. The run is saved to <code className="rounded bg-ivory-deep px-1">sop_runs</code> with you as initiator.
        </p>
        {error && <p role="alert" className="rounded-lg bg-bad-soft px-3 py-2 text-xs font-medium text-bad">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onClose} disabled={pending}>Cancel</Button>
          <Button type="submit" disabled={pending}>
            <PlayCircle className="h-4 w-4" /> {pending ? "Starting…" : "Start run"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
