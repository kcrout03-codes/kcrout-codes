# Accounting & TVM Calculator

A multi-tab accounting and time-value-of-money calculator built with **Next.js 16 (App Router)**,
**TypeScript (strict)**, **Tailwind CSS v4**, **Recharts**, **Lucide** icons, **Neon Postgres**
(via Drizzle ORM) for saved scenarios, and **Vitest** for the formula test suite.

| Tab | What it does |
| --- | --- |
| PV / FV Lump Sum | `FV = PV(1 + r/m)^(n·m)` and `PV = FV / (1 + r/m)^(n·m)`, m = 1, 2, 4, 12, 365; years or total periods |
| Annuities | Ordinary annuity vs. annuity due PV/FV, factors, and accumulation schedule |
| Loan Amortization | Level payment, total interest, full schedule that closes exactly at $0.00 |
| Depreciation | Straight-line, DDB (salvage floor + optional SL switch), 150% DB, SYD, half-year/partial-year conventions, IRS MACRS half-year (3/5/7/15-yr, Pub. 946 Table A-1) |
| NPV & IRR | Editable cash flows 0…N, NPV, NPV profile, IRR via safeguarded Newton-Raphson + bisection, multiple/no-IRR detection |
| Bond Amortization | Pricing (or issue-price override → implied yield), Discount/Premium/Par, effective interest vs. straight-line schedules, comparison chart & table |

Every tab has live recalculation, a formula breakdown, non-blocking validation warnings,
**Load sample**, **Reset**, **Export CSV**, and **Save / Load** (save, update, load, duplicate,
delete, export list). A header toggle sets rate/factor precision to 4, 5 or 6 decimals.

## Architecture

```
src/
  app/
    page.tsx                         # renders the client app shell
    api/calculations/route.ts        # GET (list, ?module=&q=&limit=) · POST (create)
    api/calculations/[id]/route.ts   # GET · PATCH · DELETE
  db/
    schema.ts                        # saved_calculations table (Drizzle)
    index.ts                         # Neon HTTP client; null when DATABASE_URL is unset (server-only)
    calculations.ts                  # data-access helpers (shared by routes + scripts)
  types/accounting.ts                # shared types for all calculators + saved payloads
  utils/                             # PURE math — no I/O, safe in client components
    tvm.ts loan.ts depreciation.ts npvIrr.ts bond.ts formatters.ts
    __tests__/                       # Vitest suites
  lib/                               # samples, result summaries, payload validation, client storage
  components/
    tabs/                            # one component per calculator
    charts/                          # TimeSeriesChart, BondComparisonChart, chart kit
    shared/                          # fields, KPI/formula cards, table, warnings, toolbar, scenario drawer
    providers/                       # settings (precision) + scenario persistence context
scripts/db.ts                        # idempotent setup / seed / reset
drizzle/                             # generated SQL migration
```

- All calculations are deterministic double-precision TypeScript running in the browser — no
  database round-trip, no intermediate rounding (formatting happens only for display).
- Database access is isolated to `src/db` and the Route Handlers. `src/db/index.ts` imports
  `server-only`, so it can never be bundled into a client component.
- **No `DATABASE_URL`?** `GET /api/calculations` reports `persistence: "local"`; the header badge
  shows **Local storage** and scenarios are saved to `localStorage`. Write endpoints answer
  `503 DB_NOT_CONFIGURED`. With a database configured the badge shows **Neon connected**.

### Schema — `saved_calculations`

| column | type | notes |
| --- | --- | --- |
| `id` | `uuid` PK | `gen_random_uuid()` |
| `module_type` | `text` | CHECK in `lump-sum, annuity, loan, depreciation, npv-irr, bond` |
| `title` | `text` | |
| `inputs_json` | `jsonb` | exact calculator inputs (rates as decimals) |
| `results_json` | `jsonb` | headline outputs (schedules are recomputed from inputs) |
| `notes` | `text` | default `''` |
| `created_at`, `updated_at` | `timestamptz` | default `now()` |

Index: `(module_type, updated_at)`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server on http://localhost:3000 |
| `npm run build` / `npm start` | Production build / serve |
| `npm test` | Vitest (`vitest run`) — all formula and schedule tests |
| `npm run lint` · `npm run typecheck` · `npm run format` | ESLint · `tsc --noEmit` · Prettier |
| `npm run db:push` | Push `src/db/schema.ts` to Neon (drizzle-kit) |
| `npm run db:generate` / `db:migrate` | Generate / apply SQL migrations in `drizzle/` |
| `npm run db:setup` | Create the table/index if missing (plain SQL, idempotent) |
| `npm run db:seed` | Setup + upsert one sample scenario per calculator (fixed IDs, idempotent) |
| `npm run db:reset` | Setup + delete **all** saved scenarios + re-seed |

Pick **one** schema path: `db:push` (simplest), `db:migrate` (tracked migrations), or `db:setup`.
`db:seed` is safe after any of them.

## Setup checklist

1. **Install & test locally**
   ```bash
   cd accounting-calculator
   npm install
   npm test
   npm run dev
   ```
   The app works immediately with browser storage (amber **Local storage** badge).
2. **Create the Neon database** — in the [Neon console](https://console.neon.tech) create a
   project, open **Connect**, and copy the *pooled* connection string.
3. **Configure locally** — `cp .env.example .env.local` and paste the string into `DATABASE_URL`.
4. **Push the schema and seed**
   ```bash
   npm run db:push
   npm run db:seed
   ```
5. **Restart `npm run dev`** — the badge turns green (**Neon connected**); open *Save / Load*
   on any tab to see the seeded sample.
6. **Push to GitHub** — commit and push the repository.
7. **Deploy on Vercel** — import the repo, set **Root Directory** to `accounting-calculator`,
   and add `DATABASE_URL` under *Project → Settings → Environment Variables* (Production and
   Preview). Alternatively, install the Neon integration from the Vercel Marketplace, which
   injects `DATABASE_URL` automatically. Redeploy.

## Calculation notes

- **DDB / 150% DB** apply the rate to beginning book value (salvage not deducted), clamp so
  book value never falls below salvage, and depreciate the remainder to salvage in the final
  year of life. The optional switch moves to straight-line once `(BV − salvage) / remaining
  life` exceeds the declining-balance amount.
- **MACRS** ignores salvage value and uses Pub. 946 Table A-1 decimals over class life + 1 years.
- **NPV** does not discount period 0 (unlike Excel's `NPV()`).
- **IRR** scans −99% to 10,000% for sign changes, refines each bracket with Newton-Raphson
  (bisection fallback), and reports `unique`, `multiple`, `no-sign-change`, or `not-found`.
- **Bonds**: with an issue-price override, the effective rate is solved from that price so the
  effective-interest schedule still lands exactly on face value. Straight-line amortization is
  permitted under US GAAP (ASC 835-30) only when not materially different from effective interest.
