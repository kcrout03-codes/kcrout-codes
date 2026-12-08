"use client";

import { Loader2, Zap } from "lucide-react";
import { useActionState } from "react";
import { demoLoginAction, type AuthFormState } from "@/app/auth-actions";
import { cx } from "./ui";

export function DemoLoginButton({ label = "Instant Demo Access (Head of Ops)", className, full }: { label?: string; className?: string; full?: boolean }) {
  const [state, action, pending] = useActionState<AuthFormState>(demoLoginAction, {});
  return (
    <form action={action} className={cx(full && "w-full")}>
      <button
        type="submit"
        disabled={pending}
        className={cx(
          "inline-flex items-center justify-center gap-2 rounded-lg bg-violet px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-violet-dark disabled:opacity-70",
          full && "w-full",
          className,
        )}
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
        {pending ? "Signing you in…" : label}
      </button>
      {state.error && (
        <p role="alert" className="mt-2 text-xs font-medium text-bad">
          {state.error}
        </p>
      )}
    </form>
  );
}
