# Floorplan Studio

Generate, inspect, edit and version **schematic** residential and small commercial
floor plans. Next.js (App Router) · TypeScript · Tailwind · Drizzle · Neon Postgres · Vercel.

> ⚠️ Layouts are schematic concept drafts, **not** stamped, code-compliant
> construction documents.

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the file tree, data model and roadmap.

## Local development

```bash
cd floorplan-studio
npm install
cp .env.example .env.local   # fill in Neon connection strings (optional for UI work)
npm run dev
```

| script | purpose |
|---|---|
| `npm run build` / `lint` / `typecheck` / `test` | CI checks |
| `npm run db:generate` | create a migration from `src/db/schema.ts` changes |
| `npm run db:migrate` | apply migrations (uses `DATABASE_URL_UNPOOLED`) |
| `npm run db:studio` | browse the database |

`GET /api/health` returns `{ status, db: "ok" | "unconfigured" | "error", ... }`.

## Connecting Neon to Vercel

1. **Create the Vercel project** from this GitHub repo and set
   **Settings → General → Root Directory** to `floorplan-studio`.
   Framework preset: Next.js. The build command comes from `vercel.json`.
2. **Add Neon** via **Storage → Create Database → Neon** (or the Neon
   integration on the Vercel Marketplace) and connect it to the project for
   Production, Preview and Development.
3. **Enable preview branches**: in the integration settings, turn on
   *create a database branch for each preview deployment*. Each PR preview then
   gets its own Neon branch (copied from your main branch's data) with its own
   `DATABASE_URL` / `DATABASE_URL_UNPOOLED` injected.
4. **Environment variables**: the integration sets `DATABASE_URL` (pooled) and
   `DATABASE_URL_UNPOOLED` (direct). Confirm both exist for each environment.
   Never prefix them with `NEXT_PUBLIC_`. LLM keys (added later) go in the same
   place as server-only variables.
5. **Migrations** run during every Vercel build via
   `npm run db:migrate:deploy`, which applies pending Drizzle migrations to that
   deployment's database (the PR's Neon branch on previews, main on production)
   and is a no-op when no database is configured.
6. **Verify**: open `https://<deployment>/api/health` and expect `"db": "ok"`.

To pull the development variables locally: `vercel env pull .env.local`.
