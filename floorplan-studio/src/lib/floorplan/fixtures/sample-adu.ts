import type { FloorPlanSpecInput } from "../spec";

/**
 * A 24' × 20' one-bedroom ADU (7315 × 6096 mm centreline), used by tests and
 * as the editor's empty-state example.
 *
 *   y=6096 ┌──────────────┬───────────┐
 *          │   Bedroom    │   Bath    │
 *   y=3353 ├──────────────┴───────────┤
 *          │      Living / Kitchen    │
 *   y=0    └──────────────────────────┘
 *          x=0           x=4267      x=7315
 */
export const sampleAdu: FloorPlanSpecInput = {
  schemaVersion: 1,
  name: "Sample ADU",
  buildingType: "adu",
  displayUnits: "imperial",
  levels: [
    {
      id: "L1",
      name: "Level 1",
      walls: [
        { id: "w-s", start: { x: 0, y: 0 }, end: { x: 7315, y: 0 }, thickness: 152, kind: "exterior" },
        { id: "w-e", start: { x: 7315, y: 0 }, end: { x: 7315, y: 6096 }, thickness: 152, kind: "exterior" },
        { id: "w-n", start: { x: 7315, y: 6096 }, end: { x: 0, y: 6096 }, thickness: 152, kind: "exterior" },
        { id: "w-w", start: { x: 0, y: 6096 }, end: { x: 0, y: 0 }, thickness: 152, kind: "exterior" },
        { id: "w-mid", start: { x: 0, y: 3353 }, end: { x: 7315, y: 3353 }, thickness: 114, kind: "interior" },
        { id: "w-bath", start: { x: 4267, y: 3353 }, end: { x: 4267, y: 6096 }, thickness: 114, kind: "interior" },
      ],
      rooms: [
        {
          id: "r-living",
          name: "Living / Kitchen",
          program: "living",
          zone: "public",
          targetAreaSqM: 20,
          requiresDaylight: true,
          polygon: [{ x: 0, y: 0 }, { x: 7315, y: 0 }, { x: 7315, y: 3353 }, { x: 0, y: 3353 }],
        },
        {
          id: "r-bed",
          name: "Bedroom",
          program: "bedroom",
          zone: "private",
          targetAreaSqM: 11,
          requiresDaylight: true,
          polygon: [{ x: 0, y: 3353 }, { x: 4267, y: 3353 }, { x: 4267, y: 6096 }, { x: 0, y: 6096 }],
        },
        {
          id: "r-bath",
          name: "Bath",
          program: "bathroom",
          zone: "private",
          targetAreaSqM: 7,
          polygon: [{ x: 4267, y: 3353 }, { x: 7315, y: 3353 }, { x: 7315, y: 6096 }, { x: 4267, y: 6096 }],
        },
      ],
      doors: [
        { id: "d-entry", wallId: "w-s", offset: 900, width: 914, kind: "swing", swingSide: "left", connects: ["exterior", "r-living"] },
        { id: "d-bed", wallId: "w-mid", offset: 2800, width: 813, kind: "swing", swingSide: "left", connects: ["r-living", "r-bed"] },
        { id: "d-bath", wallId: "w-mid", offset: 5200, width: 762, kind: "pocket", connects: ["r-living", "r-bath"] },
      ],
      windows: [
        { id: "win-living", wallId: "w-s", offset: 3500, width: 2400, kind: "sliding" },
        { id: "win-bed", wallId: "w-n", offset: 3600, width: 1200 },
        { id: "win-bath", wallId: "w-e", offset: 4400, width: 600, sillHeight: 1500 },
      ],
      labels: [{ id: "lbl-title", text: "ADU — Schematic", position: { x: 0, y: -1200 }, kind: "title" }],
      dimensions: [{ id: "dim-s", start: { x: 0, y: 0 }, end: { x: 7315, y: 0 }, offset: -900 }],
    },
  ],
  provenance: { source: "manual" },
};
