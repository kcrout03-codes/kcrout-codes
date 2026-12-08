import { describe, expect, it } from "vitest";
import {
  cleanNumber,
  formatCurrency,
  formatPercent,
  toCsv,
} from "@/utils/formatters";

describe("formatters", () => {
  it("formats currency with 2 decimals by default and no negative zero", () => {
    expect(formatCurrency(1234.567)).toBe("$1,234.57");
    expect(formatCurrency(-0.001)).toBe("$0.00");
    expect(formatCurrency(1.23456, 4)).toBe("$1.2346");
    expect(formatCurrency(NaN)).toBe("—");
  });

  it("formats rates with configurable precision", () => {
    expect(formatPercent(0.0525)).toBe("5.2500%");
    expect(formatPercent(0.0525, 6)).toBe("5.250000%");
  });

  it("cleans float noise for input display", () => {
    expect(cleanNumber(0.07 * 100)).toBe("7");
  });

  it("builds RFC 4180 CSV with escaping", () => {
    const csv = toCsv(
      [
        { a: 'He said "hi"', b: 1.5 },
        { a: "x,y", b: NaN },
      ],
      [
        { header: "Text", value: (r) => r.a },
        { header: "Num", value: (r) => r.b },
      ],
    );
    expect(csv).toBe('Text,Num\r\n"He said ""hi""",1.5\r\n"x,y",');
  });
});
