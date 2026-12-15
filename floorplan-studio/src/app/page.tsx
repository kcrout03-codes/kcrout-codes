import { FloorPlanSpecSchema, formatArea, polygonArea, sqMmToSqM } from "@/lib/floorplan";
import { sampleAdu } from "@/lib/floorplan/fixtures/sample-adu";

const ROADMAP = [
  { title: "Program brief & generator", body: "Brief form, structured JSON generation, deterministic metrics." },
  { title: "2D plan view", body: "Walls, doors with swing arcs, windows, labels, pan/zoom, layers, undo/redo, inspector." },
  { title: "Layout sanity check", body: "Overlaps, unreachable rooms, narrow clearances, target vs. computed area." },
  { title: "Versions & exports", body: "Neon-backed projects, version history, restore, JSON / SVG / DXF export." },
];

export default function HomePage() {
  // Server-rendered smoke check that the domain model parses end to end.
  const spec = FloorPlanSpecSchema.parse(sampleAdu);
  const level = spec.levels[0]!;

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Floorplan Studio</h1>
      <p className="mt-2 max-w-2xl text-stone-600">
        Generate, inspect, edit and version schematic residential and small commercial floor plans.
      </p>

      <section className="mt-10 grid gap-4 sm:grid-cols-2">
        {ROADMAP.map((item) => (
          <div key={item.title} className="rounded-lg border border-stone-200 bg-white p-4">
            <h2 className="font-medium">{item.title}</h2>
            <p className="mt-1 text-sm text-stone-600">{item.body}</p>
            <p className="mt-3 text-xs uppercase tracking-wide text-stone-400">Coming next</p>
          </div>
        ))}
      </section>

      <section className="mt-10 rounded-lg border border-stone-200 bg-white p-4">
        <h2 className="font-medium">Domain model check: {spec.name}</h2>
        <table className="mt-3 w-full text-sm">
          <thead className="text-left text-stone-500">
            <tr>
              <th className="py-1 font-normal">Room</th>
              <th className="py-1 font-normal">Zone</th>
              <th className="py-1 text-right font-normal">Centreline area</th>
            </tr>
          </thead>
          <tbody>
            {level.rooms.map((room) => (
              <tr key={room.id} className="border-t border-stone-100">
                <td className="py-1">{room.name}</td>
                <td className="py-1 text-stone-600">{room.zone}</td>
                <td className="py-1 text-right font-mono">
                  {formatArea(sqMmToSqM(polygonArea(room.polygon)), spec.displayUnits)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
