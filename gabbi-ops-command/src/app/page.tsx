import { cookies } from "next/headers";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  HeartPulse,
  Landmark,
  LineChart,
  ShieldCheck,
} from "lucide-react";
import { DemoLoginButton } from "@/components/DemoLoginButton";
import { Logo } from "@/components/Logo";
import { SESSION_COOKIE } from "@/lib/auth";

const CAPABILITIES = [
  {
    icon: LineChart,
    title: "$100M Scale & Unit Economics",
    body: "16-quarter trajectory comparing linear manual ops vs. AI-triaged care navigation, with an automation multiplier that recalculates headcount and gross margin live.",
    bullets: ["CAC, gross margin, Days in A/R, denial rate", "Quarterly OKRs with status"],
  },
  {
    icon: Building2,
    title: "Health System Go-Live Pipeline",
    body: "Stage-gate tracker from contract to live-and-ramping, with bottleneck alerts on stalled partners and one-click stage advancement.",
    bullets: ["EHR / HL7 / FHIR integration gates", "Launch new partner deals"],
  },
  {
    icon: Landmark,
    title: "Multi-State MSO/PC & Credentialing",
    body: "State-by-state readiness across PC entity, MSO management agreement, payer credentialing and licensed breast specialists.",
    bullets: ["CPOM risk and launch-readiness filters", "Specialist caseload utilization"],
  },
  {
    icon: ClipboardList,
    title: "Toggleable SOP Execution Engine",
    body: "All onboarding and operational SOPs, from credentialing and HIPAA to RCM and QBRs, with SLA gates, owners and live step tracking.",
    bullets: ["Toggle onboarding vs. operational", "Kick off and track SOP runs"],
  },
];

export default async function LandingPage() {
  const jar = await cookies();
  const signedIn = Boolean(jar.get(SESSION_COOKIE)?.value);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-ivory/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-2">
            {signedIn ? (
              <Link href="/command" className="inline-flex items-center gap-1.5 rounded-lg bg-violet px-3.5 py-2 text-sm font-semibold text-white hover:bg-violet-dark">
                Open Command Center <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-ink-soft hover:text-violet">
                  Log In
                </Link>
                <Link href="/signup" className="rounded-lg border border-line bg-white px-3.5 py-2 text-sm font-semibold text-ink hover:border-violet/40 hover:text-violet">
                  Sign Up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute -top-40 right-[-10%] h-[520px] w-[520px] rounded-full bg-cloud/60 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-40 left-[-10%] h-[420px] w-[420px] rounded-full bg-violet-soft blur-3xl" />
          <div className="relative mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:pt-20">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-cloud px-3 py-1 text-xs font-semibold text-cloud-ink">
                <HeartPulse className="h-3.5 w-3.5" /> Executive & Clinical Operations Control Tower
              </span>
              <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-5xl">
                Make late-stage breast cancer <span className="text-violet">obsolete</span> — and run the company that does it.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft">
                Gabbi exists to decrease delayed breast cancer diagnosis. Gabbi Ops Command is the operating system for scaling that
                mission to a <strong className="text-ink">$100M/year business over 4 years</strong>: partner go-lives, multi-state clinical
                infrastructure, revenue cycle, and SOP-level execution with clinical and operational discipline.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-start">
                {signedIn ? (
                  <Link href="/command" className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-violet-dark">
                    Open Command Center <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <DemoLoginButton />
                )}
                <Link href="/login" className="inline-flex items-center justify-center rounded-lg border border-line bg-white px-5 py-3 text-sm font-semibold text-ink hover:border-violet/40 hover:text-violet">
                  Log In
                </Link>
                <Link href="/signup" className="inline-flex items-center justify-center rounded-lg px-5 py-3 text-sm font-semibold text-violet hover:bg-violet-soft">
                  Sign Up
                </Link>
              </div>
              <p className="mt-3 text-xs text-ink-faint">Demo access signs you in as Head of Operations. No password needed.</p>
            </div>

            <div className="rounded-2xl border border-line bg-white/90 p-5 shadow-[0_20px_60px_-30px_rgba(76,63,171,0.35)]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">4-year operating plan</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {[
                  { k: "Target ARR", v: "$100M", s: "Q4 '29" },
                  { k: "Partner go-live SLA", v: "≤ 90 days", s: "Contract → live" },
                  { k: "Gross margin goal", v: "70%+", s: "Automated ops" },
                  { k: "Clean-claim rate", v: "≥ 95%", s: "Commercial payers" },
                ].map((m) => (
                  <div key={m.k} className="rounded-xl bg-ivory p-3">
                    <p className="text-[11px] font-medium text-ink-faint">{m.k}</p>
                    <p className="mt-1 text-xl font-bold text-ink">{m.v}</p>
                    <p className="text-[11px] text-ink-faint">{m.s}</p>
                  </div>
                ))}
              </div>
              <ul className="mt-4 space-y-2 text-sm text-ink-soft">
                {[
                  "Every go-live gated by credentialing, BAAs and SOP training",
                  "AI triage scales care navigation without linear headcount",
                  "HIPAA, CPOM and RCM controls built into daily execution",
                ].map((t) => (
                  <li key={t} className="flex gap-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 flex-none text-violet" /> {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-ink">Four core operational capabilities</h2>
              <p className="mt-1 text-sm text-ink-soft">One control tower for the CEO, Head of Ops, clinical leadership and implementation.</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {CAPABILITIES.map(({ icon: Icon, title, body, bullets }) => (
              <article key={title} className="group rounded-xl border border-line bg-white p-5 transition-shadow hover:shadow-[0_12px_32px_-18px_rgba(76,63,171,0.45)]">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-violet-soft text-violet">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="text-base font-semibold text-ink">{title}</h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">{body}</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {bullets.map((b) => (
                    <li key={b} className="inline-flex items-center gap-1.5 rounded-full bg-cloud/70 px-2.5 py-1 text-[11px] font-semibold text-cloud-ink">
                      <CheckCircle2 className="h-3 w-3" /> {b}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-6 text-center text-xs text-ink-faint">
        Gabbi Ops Command · Demo environment with fictional partners, clinicians and vendors. Not for clinical use.
      </footer>
    </div>
  );
}
