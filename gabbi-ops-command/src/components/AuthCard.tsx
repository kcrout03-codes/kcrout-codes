"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useActionState } from "react";
import { logInAction, signUpAction, type AuthFormState } from "@/app/auth-actions";
import { DemoLoginButton } from "./DemoLoginButton";
import { Logo } from "./Logo";
import { cx, inputClass, labelClass } from "./ui";

const ROLE_OPTIONS = [
  { value: "head_of_ops", label: "Head of Operations" },
  { value: "clinical_lead", label: "Clinical Lead" },
  { value: "implementation_lead", label: "Implementation Lead" },
  { value: "viewer", label: "Viewer (read-only)" },
];

export function AuthCard({ mode }: { mode: "login" | "signup" }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-6">
        <Logo />
      </div>
      <div className="w-full max-w-md rounded-2xl border border-line bg-white shadow-[0_20px_60px_-30px_rgba(76,63,171,0.35)]">
        <div className="grid grid-cols-2 gap-1 border-b border-line p-1.5" role="tablist" aria-label="Authentication">
          {(["login", "signup"] as const).map((m) => (
            <Link
              key={m}
              href={m === "login" ? "/login" : "/signup"}
              role="tab"
              aria-selected={mode === m}
              className={cx(
                "rounded-lg py-2 text-center text-sm font-semibold transition-colors",
                mode === m ? "bg-violet-soft text-violet" : "text-ink-faint hover:text-ink",
              )}
            >
              {m === "login" ? "Log In" : "Sign Up"}
            </Link>
          ))}
        </div>
        <div className="p-6">{mode === "login" ? <LoginForm /> : <SignupForm />}</div>
      </div>
      <Link href="/" className="mt-6 text-xs font-medium text-ink-faint hover:text-violet">
        ← Back to overview
      </Link>
    </div>
  );
}

function FormError({ state }: { state: AuthFormState }) {
  if (!state.error) return null;
  return (
    <p role="alert" className="rounded-lg bg-bad-soft px-3 py-2 text-xs font-medium text-bad">
      {state.error}
    </p>
  );
}

function RoleSelect({ defaultValue }: { defaultValue?: string }) {
  return (
    <select id="role" name="role" required defaultValue={defaultValue || "head_of_ops"} className={inputClass}>
      {ROLE_OPTIONS.map((r) => (
        <option key={r.value} value={r.value}>
          {r.label}
        </option>
      ))}
    </select>
  );
}

function SubmitButton({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-violet bg-white px-4 py-2.5 text-sm font-semibold text-violet hover:bg-violet-soft disabled:opacity-60"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

function LoginForm() {
  const [state, action, pending] = useActionState(logInAction, {});
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-ink">Welcome back, operator</h1>
        <p className="mt-1 text-xs text-ink-faint">Jump straight in with the demo operator, or sign in with your email and role.</p>
      </div>

      <div className="rounded-xl border border-violet/20 bg-violet-soft/60 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-violet">1-Click Demo Operator Login</p>
        <p className="mb-3 mt-1 text-xs text-ink-soft">Signs in as <strong>Head of Operations — Demo</strong> with full edit rights.</p>
        <DemoLoginButton label="Head of Operations — Demo" full />
      </div>

      <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
        <span className="h-px flex-1 bg-line" /> or sign in <span className="h-px flex-1 bg-line" />
      </div>

      <form action={action} className="space-y-3" noValidate>
        <div>
          <label htmlFor="email" className={labelClass}>Work email</label>
          <input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.fields?.email} placeholder="you@healthsystem.org" className={inputClass} />
        </div>
        <div>
          <label htmlFor="role" className={labelClass}>Role</label>
          <RoleSelect defaultValue={state.fields?.role} />
        </div>
        <FormError state={state} />
        <SubmitButton pending={pending}>Log In</SubmitButton>
      </form>
      <p className="text-center text-xs text-ink-faint">
        New here? <Link href="/signup" className="font-semibold text-violet hover:underline">Create an operator account</Link>
      </p>
    </div>
  );
}

function SignupForm() {
  const [state, action, pending] = useActionState(signUpAction, {});
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-ink">Create your operator account</h1>
        <p className="mt-1 text-xs text-ink-faint">Your profile is saved to Neon Postgres and your role controls edit rights.</p>
      </div>
      <form action={action} className="space-y-3" noValidate>
        <div>
          <label htmlFor="fullName" className={labelClass}>Full name</label>
          <input id="fullName" name="fullName" autoComplete="name" required defaultValue={state.fields?.fullName} placeholder="Jordan Rivera" className={inputClass} />
        </div>
        <div>
          <label htmlFor="email" className={labelClass}>Work email</label>
          <input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.fields?.email} placeholder="you@healthsystem.org" className={inputClass} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="role" className={labelClass}>Role</label>
            <RoleSelect defaultValue={state.fields?.role} />
          </div>
          <div>
            <label htmlFor="organization" className={labelClass}>Organization</label>
            <input id="organization" name="organization" autoComplete="organization" required defaultValue={state.fields?.organization} placeholder="Gabbi" className={inputClass} />
          </div>
        </div>
        <FormError state={state} />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-violet px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-dark disabled:opacity-60"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          Create account & enter Command Center
        </button>
      </form>
      <div className="rounded-lg bg-ivory px-3 py-2.5 text-center text-xs text-ink-soft">
        Just exploring? <DemoInline />
      </div>
    </div>
  );
}

function DemoInline() {
  return (
    <span className="mt-2 block">
      <DemoLoginButton label="Use Instant Demo Access" full className="py-2" />
    </span>
  );
}
