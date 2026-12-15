import { describe, expect, it } from "vitest";
import { sampleAdu } from "./fixtures/sample-adu";
import { checkSpecIntegrity, FloorPlanSpecSchema, parseFloorPlanSpec } from "./spec";
import { ProgramBriefSchema } from "./brief";

describe("FloorPlanSpecSchema", () => {
  it("parses the sample ADU and applies defaults", () => {
    const result = parseFloorPlanSpec(sampleAdu);
    expect(result.success).toBe(true);
    if (!result.success) return;
    const level = result.data.levels[0]!;
    expect(result.data.gridModule).toBe(300);
    expect(level.floorToCeiling).toBe(2700);
    expect(level.doors[0]!.hinge).toBe("start");
    expect(level.windows[1]!.sillHeight).toBe(900);
  });

  it("rejects rooms with fewer than 3 vertices", () => {
    const bad = structuredClone(sampleAdu);
    bad.levels[0]!.rooms[0]!.polygon = [{ x: 0, y: 0 }, { x: 1, y: 1 }];
    expect(parseFloorPlanSpec(bad).success).toBe(false);
  });

  it("rejects unknown schema versions", () => {
    expect(parseFloorPlanSpec({ ...sampleAdu, schemaVersion: 2 }).success).toBe(false);
  });

  it("produces a JSON Schema for structured generation", () => {
    const json = FloorPlanSpecSchema.toJSONSchema() as { type?: string; required?: string[] };
    expect(json.type).toBe("object");
    expect(json.required).toContain("levels");
  });
});

describe("checkSpecIntegrity", () => {
  it("passes for the sample ADU", () => {
    const spec = FloorPlanSpecSchema.parse(sampleAdu);
    expect(checkSpecIntegrity(spec)).toEqual([]);
  });

  it("flags unknown walls, overlong openings, duplicate ids and bad room refs", () => {
    const spec = FloorPlanSpecSchema.parse(sampleAdu);
    const level = spec.levels[0]!;
    level.doors[0]!.wallId = "nope";
    level.windows[0]!.offset = 7000; // 7000 + 2400 > 7315
    level.rooms[1]!.id = "r-living";
    level.doors[1]!.connects = ["r-living", "r-ghost"];
    const messages = checkSpecIntegrity(spec).map((e) => e.message);
    expect(messages).toContain('Unknown wall "nope"');
    expect(messages).toContain('"win-living" extends past the end of wall "w-s"');
    expect(messages).toContain('Duplicate id "r-living"');
    expect(messages).toContain('Unknown room "r-ghost"');
  });
});

describe("ProgramBriefSchema", () => {
  it("accepts a minimal brief", () => {
    const brief = ProgramBriefSchema.parse({
      projectName: "Backyard ADU",
      buildingType: "adu",
      units: "imperial",
      targetTotalArea: 480,
      rooms: [{ name: "Bedroom", program: "bedroom", targetArea: 120 }],
    });
    expect(brief.rooms[0]!.count).toBe(1);
    expect(brief.levels).toBe(1);
  });
});
