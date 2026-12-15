import { describe, expect, it } from "vitest";
import { boundingBox, polygonArea, polygonCentroid, signedPolygonArea } from "./geometry";
import { areaFromSqM, areaToSqM, formatArea, formatLength, sqMmToSqM } from "./units";

const square = [
  { x: 0, y: 0 },
  { x: 4000, y: 0 },
  { x: 4000, y: 3000 },
  { x: 0, y: 3000 },
];

describe("geometry", () => {
  it("computes shoelace area with sign for winding", () => {
    expect(signedPolygonArea(square)).toBe(12_000_000);
    expect(signedPolygonArea([...square].reverse())).toBe(-12_000_000);
    expect(sqMmToSqM(polygonArea(square))).toBe(12);
  });

  it("handles an L-shaped room", () => {
    const l = [
      { x: 0, y: 0 },
      { x: 4000, y: 0 },
      { x: 4000, y: 2000 },
      { x: 2000, y: 2000 },
      { x: 2000, y: 4000 },
      { x: 0, y: 4000 },
    ];
    expect(sqMmToSqM(polygonArea(l))).toBe(12);
  });

  it("finds centroids and bounding boxes", () => {
    expect(polygonCentroid(square)).toEqual({ x: 2000, y: 1500 });
    expect(boundingBox(square)).toEqual({ minX: 0, minY: 0, maxX: 4000, maxY: 3000 });
  });
});

describe("units", () => {
  it("round-trips areas between ft² and m²", () => {
    expect(areaFromSqM(areaToSqM(500, "imperial"), "imperial")).toBeCloseTo(500, 9);
    expect(areaToSqM(20, "metric")).toBe(20);
  });

  it("formats lengths and areas", () => {
    expect(formatLength(3810, "imperial")).toBe(`12'-6"`);
    expect(formatLength(3810, "metric")).toBe("3.81 m");
    expect(formatArea(20, "imperial")).toBe("215 sf");
    expect(formatArea(20, "metric")).toBe("20.0 m²");
  });
});
