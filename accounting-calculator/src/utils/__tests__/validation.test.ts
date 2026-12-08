import { describe, expect, it } from "vitest";
import { isUuid, parseSavePayload, parseUpdatePayload } from "@/lib/validation";
import { SAMPLE_INPUTS } from "@/lib/samples";
import { summarizeResults } from "@/lib/summaries";

describe("scenario payload validation", () => {
  it("accepts a valid save payload and trims the title", () => {
    const r = parseSavePayload({
      moduleType: "loan",
      title: "  Mortgage  ",
      inputs: SAMPLE_INPUTS.loan,
      results: summarizeResults("loan", SAMPLE_INPUTS.loan),
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.title).toBe("Mortgage");
      expect(r.value.notes).toBe("");
    }
  });

  it("rejects unknown modules, missing titles and non-object inputs", () => {
    expect(
      parseSavePayload({ moduleType: "crypto", title: "x", inputs: {} }).ok,
    ).toBe(false);
    expect(
      parseSavePayload({ moduleType: "loan", title: " ", inputs: {} }).ok,
    ).toBe(false);
    expect(
      parseSavePayload({ moduleType: "loan", title: "x", inputs: [] }).ok,
    ).toBe(false);
    expect(parseSavePayload(null).ok).toBe(false);
  });

  it("requires at least one field on update", () => {
    expect(parseUpdatePayload({}).ok).toBe(false);
    expect(parseUpdatePayload({ notes: "hi" })).toEqual({
      ok: true,
      value: { notes: "hi" },
    });
  });

  it("validates UUIDs", () => {
    expect(isUuid("00000000-0000-4000-8000-000000000001")).toBe(true);
    expect(isUuid("1; DROP TABLE")).toBe(false);
  });

  it("summarizes every sample into JSON-safe results", () => {
    for (const m of Object.keys(
      SAMPLE_INPUTS,
    ) as (keyof typeof SAMPLE_INPUTS)[]) {
      const summary = summarizeResults(m, SAMPLE_INPUTS[m]);
      expect(JSON.parse(JSON.stringify(summary))).toEqual(summary);
    }
  });
});
