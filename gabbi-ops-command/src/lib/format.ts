export const ROLE_LABELS: Record<string, string> = {
  head_of_ops: "Head of Ops",
  clinical_lead: "Clinical Lead",
  implementation_lead: "Implementation Lead",
  viewer: "Viewer",
};

export function money(n: number, opts: { compact?: boolean } = {}) {
  if (opts.compact) {
    if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(n >= 10_000_000 ? 1 : 2)}M`;
    if (Math.abs(n) >= 1_000) return `$${Math.round(n / 1_000)}K`;
  }
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

export function num(n: number, opts: { compact?: boolean } = {}) {
  if (opts.compact) {
    if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
    if (Math.abs(n) >= 10_000) return `${Math.round(n / 1_000)}K`;
  }
  return n.toLocaleString("en-US");
}

export function pct(n: number, digits = 1) {
  return `${(n * 100).toFixed(digits)}%`;
}

export function daysBetween(from: Date | string | number, to: Date | string | number) {
  return Math.floor((new Date(to).getTime() - new Date(from).getTime()) / 86_400_000);
}

export function shortDate(d: Date | string) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
