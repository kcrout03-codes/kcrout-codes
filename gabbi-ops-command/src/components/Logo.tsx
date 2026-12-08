import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2" aria-label="Gabbi Ops Command home">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-violet text-sm font-bold text-white shadow-sm">G</span>
      <span className="whitespace-nowrap leading-tight">
        <span className="block text-sm font-bold tracking-tight text-ink">
          Gabbi Ops Command
        </span>
        <span className="hidden text-[10px] font-medium uppercase tracking-[0.14em] text-ink-faint sm:block">Control Tower</span>
      </span>
    </Link>
  );
}
