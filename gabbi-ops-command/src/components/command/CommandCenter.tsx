"use client";

import {
  Activity,
  AlertTriangle,
  ClipboardList,
  DollarSign,
  Loader2,
  LogOut,
  RotateCcw,
  Stethoscope,
  Users,
} from "lucide-react";
import { useCallback, useState, useTransition, type ReactNode } from "react";
import { signOutAction } from "@/app/auth-actions";
import { resetDemoData } from "@/app/command/actions";
import { money, num, pct, ROLE_LABELS } from "@/lib/format";
import { Logo } from "../Logo";
import { Badge, Button, cx, Modal } from "../ui";
import { AutomationTab } from "./AutomationTab";
import { PipelineTab } from "./PipelineTab";
import { ScaleTab } from "./ScaleTab";
import { SopEngine } from "./SopEngine";
import { StatesTab } from "./StatesTab";
import { ToastProvider, useToast } from "./toast";
import { TABS, type TabId } from "./tabs";
import type { DashboardData, Operator } from "./types";

type Props = { user: Operator; data: DashboardData; initialTab: TabId; initialSop: string | null };

export function CommandCenter(props: Props) {
  return (
    <ToastProvider>
      <CommandCenterInner {...props} />
    </ToastProvider>
  );
}

function CommandCenterInner({ user, data, initialTab, initialSop }: Props) {
  const [tab, setTab] = useState<TabId>(initialTab);

  const selectTab = useCallback((id: TabId) => {
    setTab(id);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", id);
    if (id !== "sops") url.searchParams.delete("sop");
    window.history.replaceState(null, "", url);
  }, []);

  return (
    <div className="min-h-screen">
      <SessionHeader user={user} onOpenSops={() => selectTab("sops")} />
      <KpiRibbon data={data} onOpenTab={selectTab} />

      <div className="sticky top-[57px] z-20 border-b border-line bg-ivory/95 backdrop-blur">
        <nav className="scrollbar-thin mx-auto flex max-w-[1440px] gap-1 overflow-x-auto px-3 sm:px-6" role="tablist" aria-label="Command center sections">
          {TABS.map(({ id, label, short, icon: Icon }) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => selectTab(id)}
              className={cx(
                "flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-semibold transition-colors",
                tab === id ? "border-violet text-violet" : "border-transparent text-ink-faint hover:text-ink",
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="hidden lg:inline">{label}</span>
              <span className="lg:hidden">{short}</span>
            </button>
          ))}
        </nav>
      </div>

      <main className="mx-auto max-w-[1440px] px-3 py-5 sm:px-6" role="tabpanel">
        {tab === "scale" && <ScaleTab data={data} />}
        {tab === "pipeline" && <PipelineTab data={data} canEdit={user.canEdit} />}
        {tab === "states" && <StatesTab data={data} />}
        {tab === "automation" && <AutomationTab data={data} canEdit={user.canEdit} />}
        {tab === "sops" && <SopEngine data={data} user={user} initialSop={initialSop} />}
      </main>

      <Footer canEdit={user.canEdit} />
    </div>
  );
}

function SessionHeader({ user, onOpenSops }: { user: Operator; onOpenSops: () => void }) {
  const [pending, startTransition] = useTransition();
  return (
    <header className="sticky top-0 z-30 h-[57px] border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-3 sm:px-6">
        <Logo href="/command" />
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden sm:block">
            <Button variant="secondary" size="sm" onClick={onOpenSops}>
              <ClipboardList className="h-3.5 w-3.5" /> SOP Engine
            </Button>
          </span>
          <div className="hidden text-right md:block">
            <p className="text-sm font-semibold leading-tight text-ink">{user.fullName}</p>
            <p className="text-[11px] text-ink-faint">{user.organization}</p>
          </div>
          <Badge tone="cloud">{ROLE_LABELS[user.role] ?? user.role}</Badge>
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() => startTransition(() => signOutAction())}
            aria-label="Sign out"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
            <span className="hidden sm:inline">Sign Out</span>
          </Button>
        </div>
      </div>
    </header>
  );
}

function Kpi({ icon, label, value, sub, tone, onClick }: { icon: ReactNode; label: string; value: string; sub: ReactNode; tone?: "ok" | "warn" | "bad"; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className="group flex min-w-0 flex-col rounded-xl border border-line bg-white px-3.5 py-3 text-left transition-colors hover:border-violet/40"
    >
      <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
        {icon}
        <span className="truncate">{label}</span>
      </span>
      <span className="mt-1 flex items-baseline gap-2">
        <span className="text-xl font-bold tracking-tight text-ink sm:text-2xl">{value}</span>
        {tone && (
          <span
            className={cx("h-2 w-2 rounded-full", tone === "ok" && "bg-ok", tone === "warn" && "bg-warn", tone === "bad" && "bg-bad")}
            aria-hidden
          />
        )}
      </span>
      <span className="mt-0.5 truncate text-[11px] text-ink-faint">{sub}</span>
    </button>
  );
}

function KpiRibbon({ data, onOpenTab }: { data: DashboardData; onOpenTab: (t: TabId) => void }) {
  const k = data.kpis;
  const utilTone = k.specialistUtilization > 0.9 ? "bad" : k.specialistUtilization >= 0.75 ? "ok" : "warn";
  const claimTone = k.cleanClaimRate >= 0.95 ? "ok" : k.cleanClaimRate >= 0.9 ? "warn" : "bad";
  const b = k.alertBreakdown;
  return (
    <div className="border-b border-line bg-ivory">
      <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-2 px-3 py-3 sm:px-6 md:grid-cols-3 xl:grid-cols-5">
        <Kpi
          icon={<DollarSign className="h-3.5 w-3.5" />}
          label="ARR Run-Rate"
          value={money(k.arrRunRate, { compact: true })}
          sub={`${k.arrQuarterLabel} · +${money(k.pipelineArr, { compact: true })} contracted in pipeline`}
          onClick={() => onOpenTab("scale")}
        />
        <Kpi
          icon={<Users className="h-3.5 w-3.5" />}
          label="Active Covered Lives"
          value={num(k.coveredLives, { compact: true })}
          sub={`+${num(k.implementingLives, { compact: true })} in implementation`}
          onClick={() => onOpenTab("pipeline")}
        />
        <Kpi
          icon={<Stethoscope className="h-3.5 w-3.5" />}
          label="Specialist Utilization"
          value={pct(k.specialistUtilization, 0)}
          tone={utilTone}
          sub={`${k.overCapacitySpecialists} at/over capacity · target 75–90%`}
          onClick={() => onOpenTab("states")}
        />
        <Kpi
          icon={<Activity className="h-3.5 w-3.5" />}
          label="Commercial Clean-Claim"
          value={pct(k.cleanClaimRate)}
          tone={claimTone}
          sub="Target ≥ 95% first-pass"
          onClick={() => onOpenTab("scale")}
        />
        <Kpi
          icon={<AlertTriangle className="h-3.5 w-3.5" />}
          label="Open Compliance / SLA Alerts"
          value={String(k.openAlerts)}
          tone={k.openAlerts === 0 ? "ok" : k.openAlerts <= 4 ? "warn" : "bad"}
          sub={`${b.openEscalations} escalations · ${b.stalledPartners} stalled · ${b.vendorFlags} vendor · ${b.overdueRuns} SOP overdue`}
          onClick={() => onOpenTab("automation")}
        />
      </div>
    </div>
  );
}

function Footer({ canEdit }: { canEdit: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  const doReset = () =>
    startTransition(async () => {
      const res = await resetDemoData();
      setConfirming(false);
      if (res.ok) toast("ok", "Demo data reset. Operational & SOP tables re-seeded; your session was preserved.");
      else toast("bad", res.error);
    });

  return (
    <footer className="mt-6 border-t border-line bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-3 px-3 py-4 text-xs text-ink-faint sm:flex-row sm:items-center sm:px-6">
        <p>Gabbi Ops Command · Live data from Neon Postgres · Fictional demo partners, clinicians and vendors.</p>
        <Button variant="danger" size="sm" disabled={!canEdit} onClick={() => setConfirming(true)} title={canEdit ? undefined : "Viewer accounts are read-only"}>
          <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
        </Button>
      </div>
      <Modal open={confirming} onClose={() => !pending && setConfirming(false)} title="Reset demo data?">
        <p className="text-sm text-ink-soft">
          This truncates and re-seeds partners, states, specialists, financials, vendors, escalations, SOP playbooks and SOP runs.
          Operator accounts and active sessions are preserved.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirming(false)} disabled={pending}>
            Cancel
          </Button>
          <Button variant="primary" onClick={doReset} disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
            Reset & re-seed
          </Button>
        </div>
      </Modal>
    </footer>
  );
}
