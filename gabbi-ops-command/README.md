# Gabbi Ops Command

An Executive & Clinical Operations Control Tower and SOP Execution Platform for a digital health company that focuses on breast cancer risk assessment and care navigation, and is scaling toward $100M ARR.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Lucide · Recharts · Drizzle ORM · Neon Postgres (`@neondatabase/serverless`, HTTP driver)

## Quick start

```bash
cp .env.example .env.local   # set DATABASE_URL to your Neon connection string
npm install
npm run dev
```

Open http://localhost:3000 and click **Instant Demo Access (Head of Ops)**.

You don't need to run a migration step. The first request creates every table (`CREATE TABLE IF NOT EXISTS`) and seeds each empty table. You can also trigger this yourself:

```bash
curl http://localhost:3000/api/seed
```

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Public landing page: mission hero, the four capability cards, and the Log In, Sign Up and Instant Demo CTAs |
| `/login`, `/signup` | Tabbed auth. Sign up writes to `users`. Log in matches email and role. The 1-click demo operator signs in as *Head of Operations — Demo* |
| `/command` | Authenticated Command Center: KPI ribbon, five tabs, and the Reset Demo Data footer. `?tab=` and `?sop=` support deep links |
| `/api/seed` | `GET`/`POST`: idempotent schema creation and seed-if-empty. `POST ?reset=true` truncates and re-seeds the operational and SOP tables. This needs a signed-in editor |

## Data model (`src/db/schema.ts`)

`users`, `sessions`, `partners`, `state_compliance`, `specialists`, `financial_metrics`, `okrs`, `automation_workflows`, `vendors_compliance`, `escalation_events`, `sop_playbooks`, `sop_runs`.

- Sessions are random 256-bit tokens. They're stored in `sessions` and sent in an httpOnly cookie.
- **Reset Demo Data** truncates every operational and SOP table. It leaves `users` and `sessions` alone, so you stay signed in.
- `viewer` accounts are read-only. Every server action re-checks this on the server.
- Ticking an SOP step updates the JSONB array with a single atomic `jsonb_set`, so two operators ticking at once can't overwrite each other.

## Scripts

- `npm run build`: production build (type-checks)
- `npm run lint`: ESLint (`eslint-config-next`)
- `npm run typecheck`: `tsc --noEmit`
- `npm run db:generate` / `npm run db:push`: drizzle-kit (optional; the app bootstraps its own schema)

### Local testing without Neon

Set `DATABASE_URL=pglite:./.pglite` to run against an in-process Postgres ([PGlite](https://pglite.dev)) that persists to disk. Use this only for local development and testing.

All partners, clinicians and vendors in the seed data are fictional.
