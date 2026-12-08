import Link from "next/link";
import { DatabaseZap } from "lucide-react";
import { Logo } from "../Logo";

export function SetupNotice({ message }: { message: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <Logo />
      <div className="mt-6 w-full max-w-lg rounded-2xl border border-line bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 text-bad">
          <DatabaseZap className="h-5 w-5" />
          <h1 className="text-base font-semibold">Couldn&apos;t load the Command Center</h1>
        </div>
        <p className="mt-2 text-sm text-ink-soft">The app could not read from Neon Postgres.</p>
        <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-lg bg-ivory p-3 text-xs text-ink">{message}</pre>
        <ol className="mt-4 list-decimal space-y-1 pl-5 text-xs text-ink-soft">
          <li>Set <code>DATABASE_URL</code> to your Neon connection string (see <code>.env.example</code>).</li>
          <li>Visit <code>/api/seed</code> to create tables and load demo data (also runs automatically).</li>
          <li>Reload this page.</li>
        </ol>
        <div className="mt-5 flex gap-2">
          <Link href="/command" className="rounded-lg bg-violet px-3.5 py-2 text-sm font-semibold text-white hover:bg-violet-dark">Retry</Link>
          <Link href="/" className="rounded-lg border border-line px-3.5 py-2 text-sm font-semibold text-ink hover:text-violet">Home</Link>
        </div>
      </div>
    </div>
  );
}
