"use client";

import { AlertOctagon, ArrowRight, Flag, Loader2, Plus, Rocket } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { advancePartnerStage, launchNewPartner, setPartnerBottleneck } from "@/app/command/actions";
import type { Partner } from "@/db/schema";
import { PARTNER_STAGES } from "@/lib/constants";
import { daysBetween, money, num, shortDate } from "@/lib/format";
import { Badge, Button, Card, cx, Drawer, inputClass, labelClass, Modal } from "../ui";
import { useToast } from "./toast";
import type { DashboardData } from "./types";

/** Max days a partner should sit in each stage before it is flagged. */
const STAGE_SLA_DAYS: Record<string, number | null> = {
  "Contract Signed": 14,
  "EHR/Data Integration": 30,
  "Clinician Credentialing": 21,
  "Staffing & SOP Training": 14,
  "Live & Ramping": null,
};

export function PipelineTab({ data, canEdit }: { data: DashboardData; canEdit: boolean }) {
  const [launchOpen, setLaunchOpen] = useState(false);
  const [flagging, setFlagging] = useState<Partner | null>(null);

  const overSla = data.partners.filter((p) => {
    const sla = STAGE_SLA_DAYS[p.stage];
    return sla !== null && daysBetween(p.stageEnteredAt, data.asOf) > (sla ?? Infinity);
  });
  const alerts = data.partners.filter((p) => p.isStalled || overSla.includes(p));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">Partner Go-Live Pipeline</h2>
          <p className="text-xs text-ink-faint">
            {data.partners.length} partners · {money(data.partners.reduce((a, p) => a + p.contractArr, 0), { compact: true })} contracted ARR ·
            stage-gated from signature to live
          </p>
        </div>
        <Button onClick={() => setLaunchOpen(true)} disabled={!canEdit}>
          <Rocket className="h-4 w-4" /> Launch New Partner
        </Button>
      </div>

      {alerts.length > 0 && (
        <Card className="border-bad/25">
          <div className="flex items-center gap-2 border-b border-bad/15 bg-bad-soft/60 px-4 py-2.5">
            <AlertOctagon className="h-4 w-4 text-bad" />
            <h3 className="text-sm font-semibold text-bad">Bottleneck alerts · {alerts.length}</h3>
          </div>
          <ul className="divide-y divide-line">
            {alerts.map((p) => (
              <li key={p.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-start sm:gap-4">
                <div className="min-w-[220px]">
                  <p className="text-sm font-semibold text-ink">{p.name}</p>
                  <p className="text-xs text-ink-faint">
                    {p.stage} · {daysBetween(p.stageEnteredAt, data.asOf)}d in stage (SLA {STAGE_SLA_DAYS[p.stage]}d)
                  </p>
                </div>
                <p className="flex-1 text-xs leading-relaxed text-ink-soft">
                  {p.bottleneckNote ?? "Stage SLA exceeded — no bottleneck note logged. Flag the blocker so owners can act."}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="scrollbar-thin -mx-3 overflow-x-auto px-3 pb-2 sm:-mx-6 sm:px-6">
        <div className="grid min-w-[1100px] grid-cols-5 gap-3">
          {PARTNER_STAGES.map((stage, idx) => {
            const items = data.partners.filter((p) => p.stage === stage);
            return (
              <div key={stage} className="flex flex-col rounded-xl border border-line bg-ivory-deep/60">
                <div className="flex items-center justify-between px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-[10px] font-bold text-violet ring-1 ring-line">{idx + 1}</span>
                    <h3 className="text-xs font-semibold text-ink">{stage}</h3>
                  </div>
                  <Badge tone="cloud">{items.length}</Badge>
                </div>
                <div className="flex flex-1 flex-col gap-2 px-2 pb-2">
                  {items.length === 0 && <p className="rounded-lg border border-dashed border-line px-3 py-6 text-center text-[11px] text-ink-faint">No partners</p>}
                  {items.map((p) => (
                    <PartnerCard key={p.id} asOf={data.asOf} partner={p} canEdit={canEdit} overSla={overSla.includes(p)} onFlag={() => setFlagging(p)} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <LaunchPartnerDrawer open={launchOpen} asOf={data.asOf} onClose={() => setLaunchOpen(false)} />
      <BottleneckModal partner={flagging} onClose={() => setFlagging(null)} />
    </div>
  );
}

function PartnerCard({ asOf, partner: p, canEdit, overSla, onFlag }: { asOf: number; partner: Partner; canEdit: boolean; overSla: boolean; onFlag: () => void }) {
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const isLive = p.stage === "Live & Ramping";
  const days = daysBetween(p.stageEnteredAt, asOf);
  const next = PARTNER_STAGES[PARTNER_STAGES.indexOf(p.stage) + 1];

  const advance = () =>
    startTransition(async () => {
      const res = await advancePartnerStage(p.id);
      if (res.ok) toast("ok", `${p.name} advanced to ${res.data.stage}.`);
      else toast("bad", res.error);
    });

  return (
    <article
      className={cx(
        "rounded-lg border bg-white p-3 shadow-[0_1px_2px_rgba(28,26,41,0.04)]",
        p.isStalled ? "border-bad/40" : overSla ? "border-warn/50" : "border-line",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-semibold leading-snug text-ink">{p.name}</p>
        {p.isStalled ? <Badge tone="bad" dot>Stalled</Badge> : isLive ? <Badge tone="ok" dot>Live</Badge> : overSla ? <Badge tone="warn" dot>Over SLA</Badge> : <Badge tone="ok" dot>On Track</Badge>}
      </div>
      <p className="mt-0.5 text-[11px] text-ink-faint">
        {p.partnerType} · {p.state} · {p.ehrSystem}
      </p>
      <dl className="mt-2 grid grid-cols-3 gap-1 text-[11px]">
        <div>
          <dt className="text-ink-faint">ARR</dt>
          <dd className="font-semibold text-ink">{money(p.contractArr, { compact: true })}</dd>
        </div>
        <div>
          <dt className="text-ink-faint">Lives</dt>
          <dd className="font-semibold text-ink">{num(p.coveredLives, { compact: true })}</dd>
        </div>
        <div>
          <dt className="text-ink-faint">In stage</dt>
          <dd className={cx("font-semibold", p.isStalled ? "text-bad" : overSla ? "text-warn" : "text-ink")}>{days}d</dd>
        </div>
      </dl>
      {p.isStalled && p.bottleneckNote && <p className="mt-2 line-clamp-3 rounded-md bg-bad-soft/60 px-2 py-1.5 text-[11px] leading-snug text-bad">{p.bottleneckNote}</p>}
      <p className="mt-2 text-[11px] text-ink-faint">
        Go-live {shortDate(p.targetGoLive)} · {p.owner}
      </p>
      {canEdit && (
        <div className="mt-2.5 flex gap-1.5">
          {!isLive && (
            <Button size="sm" className="flex-1" onClick={advance} disabled={pending} title={`Advance to ${next}`}>
              {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
              Advance
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={onFlag} disabled={pending} aria-label={p.isStalled ? "Edit bottleneck" : "Flag bottleneck"}>
            <Flag className="h-3.5 w-3.5" />
            {isLive && (p.isStalled ? "Edit flag" : "Flag issue")}
          </Button>
        </div>
      )}
    </article>
  );
}

function BottleneckModal({ partner, onClose }: { partner: Partner | null; onClose: () => void }) {
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const save = (note: string | null) =>
    startTransition(async () => {
      if (!partner) return;
      const res = await setPartnerBottleneck(partner.id, note);
      if (res.ok) {
        toast("ok", note ? `Bottleneck flagged on ${partner.name}.` : `Bottleneck cleared for ${partner.name}.`);
        onClose();
      } else toast("bad", res.error);
    });

  return (
    <Modal open={Boolean(partner)} onClose={onClose} title={partner ? `Bottleneck · ${partner.name}` : "Bottleneck"}>
      {partner && (
        <form
          key={partner.id}
          onSubmit={(e) => {
            e.preventDefault();
            const note = String(new FormData(e.currentTarget).get("note") ?? "");
            save(note.trim() || null);
          }}
          className="space-y-3"
        >
          <div>
            <label htmlFor="note" className={labelClass}>What is blocking this partner?</label>
            <textarea id="note" name="note" rows={4} defaultValue={partner.bottleneckNote ?? ""} className={inputClass} placeholder="e.g. FHIR sandbox credentials not issued; partner IT security review pending." />
          </div>
          <div className="flex justify-between gap-2">
            {partner.isStalled ? (
              <Button type="button" variant="secondary" onClick={() => save(null)} disabled={pending}>
                Clear bottleneck
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />} Flag as stalled
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function LaunchPartnerDrawer({ open, onClose, asOf }: { open: boolean; onClose: () => void; asOf: number }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();
  const defaultGoLive = new Date(asOf + 90 * 86_400_000).toISOString().slice(0, 10);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setError(null);
    startTransition(async () => {
      const res = await launchNewPartner({
        name: String(fd.get("name") ?? ""),
        partnerType: String(fd.get("partnerType") ?? ""),
        state: String(fd.get("state") ?? ""),
        coveredLives: Number(fd.get("coveredLives")),
        contractArr: Number(fd.get("contractArr")),
        ehrSystem: String(fd.get("ehrSystem") ?? ""),
        executiveSponsor: String(fd.get("executiveSponsor") ?? ""),
        owner: String(fd.get("owner") ?? ""),
        targetGoLive: String(fd.get("targetGoLive") ?? ""),
      });
      if (res.ok) {
        toast("ok", `${res.data.name} added at Contract Signed.`);
        form.reset();
        onClose();
      } else setError(res.error);
    });
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Launch New Partner"
      subtitle="Inserts a new health system deal into the go-live pipeline at Contract Signed"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" form="launch-partner" disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Launch partner
          </Button>
        </div>
      }
    >
      <form id="launch-partner" onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="name" className={labelClass}>Health system / partner name</label>
          <input id="name" name="name" required minLength={3} className={inputClass} placeholder="e.g. Bayview Women's Health" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="partnerType" className={labelClass}>Partner type</label>
            <select id="partnerType" name="partnerType" className={inputClass} defaultValue="Health System">
              <option>Health System</option>
              <option>OB/GYN Group</option>
              <option>OB/GYN Network</option>
              <option>Payer</option>
              <option>Employer</option>
            </select>
          </div>
          <div>
            <label htmlFor="state" className={labelClass}>State (2-letter)</label>
            <input id="state" name="state" required maxLength={2} className={cx(inputClass, "uppercase")} placeholder="TX" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="coveredLives" className={labelClass}>Covered lives</label>
            <input id="coveredLives" name="coveredLives" type="number" min={1} required className={inputClass} placeholder="150000" />
          </div>
          <div>
            <label htmlFor="contractArr" className={labelClass}>Contract ARR ($)</label>
            <input id="contractArr" name="contractArr" type="number" min={1} required className={inputClass} placeholder="1200000" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="ehrSystem" className={labelClass}>EHR system</label>
            <select id="ehrSystem" name="ehrSystem" className={inputClass} defaultValue="Epic">
              <option>Epic</option>
              <option>Oracle Health (Cerner)</option>
              <option>athenahealth</option>
              <option>eClinicalWorks</option>
              <option>MEDITECH</option>
            </select>
          </div>
          <div>
            <label htmlFor="targetGoLive" className={labelClass}>Target go-live</label>
            <input id="targetGoLive" name="targetGoLive" type="date" required defaultValue={defaultGoLive} className={inputClass} />
          </div>
        </div>
        <div>
          <label htmlFor="executiveSponsor" className={labelClass}>Executive sponsor</label>
          <input id="executiveSponsor" name="executiveSponsor" className={inputClass} placeholder="e.g. VP, Women's Health Service Line" />
        </div>
        <div>
          <label htmlFor="owner" className={labelClass}>Implementation owner</label>
          <input id="owner" name="owner" className={inputClass} placeholder="Implementation — Team A" />
        </div>
        <p className="rounded-lg bg-cloud/50 px-3 py-2 text-[11px] text-cloud-ink">
          Next steps: kick off <strong>SOP-05 B2B Enterprise / Payer Implementation</strong> from the SOP Engine to track BAA, HL7/FHIR and UAT gates.
        </p>
        {error && <p role="alert" className="rounded-lg bg-bad-soft px-3 py-2 text-xs font-medium text-bad">{error}</p>}
      </form>
    </Drawer>
  );
}
