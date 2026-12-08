"use client";

import { useEffect } from "react";

export default function CommandError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 text-center shadow-sm">
        <h1 className="text-base font-semibold text-ink">Something went wrong in the Command Center</h1>
        <p className="mt-2 text-sm text-ink-soft">The error has been logged. You can retry without losing your session.</p>
        {error.digest && <p className="mt-2 text-[11px] text-ink-faint">Ref: {error.digest}</p>}
        <button onClick={reset} className="mt-4 rounded-lg bg-violet px-4 py-2 text-sm font-semibold text-white hover:bg-violet-dark">
          Try again
        </button>
      </div>
    </div>
  );
}
