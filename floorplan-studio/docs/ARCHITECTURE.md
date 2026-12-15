# Floorplan Studio — Architecture Outline

> Generated layouts are **schematic concept drafts**, not stamped, code-compliant
> construction documents. The UI shows this on every page and every export embeds it.

## Principles

1. **The LLM proposes, TypeScript decides.** The model returns a `FloorPlanSpec`
   as structured JSON. All areas, metrics and sanity checks are computed by
   deterministic, unit-tested code. Model-supplied numbers are never trusted.
2. **One canonical unit.** Every length in a spec is millimetres; every area is m².
   Imperial ft/in appears only in formatting and form input.
3. **Append-only history.** Saving or restoring always writes a new
   `floor_plan_versions` row; nothing is overwritten.
4. **Server-only secrets.** `DATABASE_URL`, `DATABASE_URL_UNPOOLED` and LLM keys
   are read only in route handlers / server modules. `src/db/client.ts` imports
   `server-only`, so importing it from a Client Component fails the build.

## Repository file tree

`✅` = in this PR, `◻️` = planned for later PRs.

```
floorplan-studio/
├── .env.example                        ✅ server-only variables, no real values
├── drizzle.config.ts                   ✅ uses DATABASE_URL_UNPOOLED for migrations
├── drizzle/                            ✅ generated SQL migrations (0000_init.sql)
├── vercel.json                         ✅ build = migrate-if-configured && next build
├── scripts/migrate-if-configured.mjs   ✅ skips migration when no DB is set
├── docs/ARCHITECTURE.md                ✅ this file
└── src/
    ├── app/
    │   ├── layout.tsx                  ✅ global disclaimer banner
    │   ├── page.tsx                    ✅ landing + domain-model smoke check
    │   ├── projects/
    │   │   ├── page.tsx                ◻️ project list
    │   │   ├── new/page.tsx            ◻️ program brief form
    │   │   └── [projectId]/page.tsx    ◻️ editor (plan view, inspector, sanity, history)
    │   └── api/
    │       ├── health/route.ts         ✅ liveness + `select 1`
    │       ├── generate/route.ts       ◻️ brief → LLM → validated FloorPlanSpec (+ generation_runs row)
    │       ├── projects/route.ts       ◻️ list / create
    │       └── projects/[id]/
    │           ├── versions/route.ts   ◻️ list / save new version (server recomputes metrics)
    │           ├── versions/[n]/restore/route.ts  ◻️
    │           └── export/route.ts     ◻️ ?format=json|svg|dxf&version=n
    ├── components/
    │   ├── SchematicDisclaimer.tsx     ✅
    │   ├── brief/BriefForm.tsx         ◻️
    │   ├── plan/PlanCanvas.tsx         ◻️ SVG renderer, pan/zoom, layers
    │   ├── plan/layers/*.tsx           ◻️ Walls, Rooms, Doors (swing arcs), Windows, Labels, Dimensions
    │   ├── inspector/*.tsx             ◻️ room / wall / opening property panels
    │   ├── SanityPanel.tsx             ◻️
    │   └── VersionHistory.tsx          ◻️
    ├── db/
    │   ├── schema.ts                   ✅ projects, floor_plan_versions, generation_runs
    │   ├── client.ts                   ✅ Neon HTTP + Drizzle (server-only)
    │   └── queries/*.ts                ◻️ typed data access
    └── lib/
        ├── floorplan/
        │   ├── spec.ts                 ✅ FloorPlanSpec Zod schema + types + integrity checks
        │   ├── brief.ts                ✅ ProgramBrief schema
        │   ├── metrics.ts              ✅ PlanMetrics / SanityIssue types
        │   ├── units.ts                ✅ mm ⇄ ft/in, m² ⇄ ft², formatting
        │   ├── geometry.ts             ✅ shoelace area, centroid, bbox
        │   ├── fixtures/sample-adu.ts  ✅
        │   ├── compute-metrics.ts      ◻️ net/gross/wall/circulation areas
        │   ├── sanity.ts               ◻️ overlap, reachability graph, clearances, area deltas
        │   └── parametric.ts           ◻️ deterministic fallback generator (no LLM)
        ├── editor/history.ts           ◻️ undo/redo command stack
        ├── export/{json,svg,dxf}.ts    ◻️ DXF only if it stays clean (R12 ASCII, LINE/ARC/TEXT)
        └── llm/generate-layout.ts      ◻️ prompt, JSON-schema output, retry-on-invalid
```

## `FloorPlanSpec` (see `src/lib/floorplan/spec.ts`)

Zod schemas are the source of truth; TS types come from `z.infer`, and
`FloorPlanSpecSchema.toJSONSchema()` feeds structured LLM output.

```ts
type Point = { x: number; y: number };            // mm, +y = plan north

interface FloorPlanSpec {
  schemaVersion: 1;
  name: string;
  buildingType: "single_family_home" | "adu" | "small_studio" | "clinic" | "small_office" | "retail" | "other";
  displayUnits: "imperial" | "metric";
  gridModule: number;                             // mm, default 300
  northAngle: number;                             // degrees
  levels: Level[];                                // ≥ 1
  provenance: { source: "generated" | "parametric" | "manual" | "imported"; generationRunId?: string; createdAt?: string };
}

interface Level {
  id: string; name: string;
  elevation: number; floorToCeiling: number;      // mm
  walls: Wall[]; rooms: Room[]; doors: Door[]; windows: Window[];
  labels: Label[]; dimensions: Dimension[];
}

interface Wall   { id; start: Point; end: Point; thickness: number; kind: "exterior" | "interior" | "partition"; height?: number }
interface Room   { id; name; program: RoomProgram; zone: "public" | "private" | "service" | "circulation";
                   polygon: Point[];              // centreline, CCW, ≥ 3 vertices
                   targetAreaSqM?; minClearWidth?; requiresDaylight?; notes? }
interface Door   { id; wallId; offset; width;     // offset = mm from wall.start to near jamb
                   kind: "swing" | "double_swing" | "sliding" | "pocket" | "bifold" | "cased_opening";
                   hinge: "start" | "end"; swingSide: "left" | "right";
                   connects?: [roomIdOrExterior, roomIdOrExterior] }   // drives reachability
interface Window { id; wallId; offset; width; sillHeight; headHeight; kind: "fixed" | "casement" | ... }
interface Label  { id; text; position: Point; kind: "room" | "note" | "title"; rotation; roomId? }
interface Dimension { id; start: Point; end: Point; offset }
```

`checkSpecIntegrity()` adds what Zod can't: unique ids, openings referencing
real walls and fitting within them, door/label room references, zero-length walls.

### Computed outputs (`metrics.ts`)

- `PlanMetrics`: per-room gross (centreline) and net (clear) area, net program
  area, circulation area, wall area, gross floor area, target vs. computed delta,
  circulation and efficiency ratios.
- `SanityIssue`: `{ code, severity, message, refs[], levelId? }` with codes
  `ROOM_OVERLAP`, `UNREACHABLE_ROOM`, `NARROW_CLEARANCE`, `AREA_MISMATCH`,
  `TOTAL_AREA_MISMATCH`, `OPENING_OFF_WALL`, `OPENING_OVERLAP`, `NO_DAYLIGHT`,
  `NO_EXTERIOR_DOOR`, `INTEGRITY`. `refs` drive highlighting in the plan view.

## Drizzle schema (see `src/db/schema.ts`, `drizzle/0000_init.sql`)

| table | key columns |
|---|---|
| `projects` | `id uuid pk`, `name`, `building_type enum`, `display_units enum`, `description`, `created_at`, `updated_at`, `archived_at` |
| `floor_plan_versions` | `id`, `project_id → projects (cascade)`, `version_number int` (unique per project, > 0), `source enum(generated, edited, restored, imported)`, `brief_snapshot jsonb`, `spec jsonb`, `metrics jsonb`, `sanity_issues jsonb`, `notes`, `generation_run_id → generation_runs (set null)`, `restored_from_version_id → self (set null)`, `created_at` |
| `generation_runs` | `id`, `project_id → projects (cascade, nullable)`, `provider`, `model`, `prompt_version`, `status enum(pending, succeeded, invalid_output, failed)`, `brief jsonb`, `raw_output jsonb`, `validation_errors jsonb`, `error_message`, `latency_ms`, `input_tokens`, `output_tokens`, `created_at`, `completed_at` |

Version numbers are allocated with `INSERT … SELECT coalesce(max(version_number), 0) + 1`;
the unique index turns a concurrent-save race into a retryable conflict.

No auth/ownership yet. When auth lands, add `owner_id` to `projects` and scope
every query by it.

## Planned PR sequence

1. **Foundation** (this PR): scaffold, domain types, DB schema + migration, health route, setup docs.
2. **Metrics & sanity check**: `compute-metrics.ts`, `sanity.ts`, parametric generator, tests.
3. **Plan view**: SVG renderer, layers, pan/zoom, dimensions, door arcs.
4. **Editor**: inspector, undo/redo, snapping.
5. **Persistence**: project/version API routes, history panel, restore.
6. **LLM generation**: `/api/generate`, `generation_runs` logging, retry on invalid output.
7. **Exports**: JSON, SVG, then DXF if it passes round-trip checks.
