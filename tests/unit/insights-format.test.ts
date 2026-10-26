import {
  formatAxisDate,
  formatCompact,
  formatCount,
  formatFullDate,
} from "@/lib/insights/format";

describe("insights formatting", () => {
  it("writes the full date in Arabic as Gregorian with western digits", () => {
    expect(formatFullDate("2026-10-22T00:00:00.000Z", "ar")).toBe(
      "22 أكتوبر 2026",
    );
    expect(formatFullDate("2026-10-22", "en")).toBe("October 22, 2026");
    expect(formatFullDate("nope", "ar")).toBe("");
  });

  it("uses western digits for counts and axis labels in Arabic", () => {
    expect(formatCount(12345, "ar")).toMatch(/^12.345$/);
    expect(formatCompact(1500, "ar")).toMatch(/^1\.5/);
    expect(formatAxisDate("2026-10-22", false, "ar")).toBe("22 أكتوبر");
    expect(formatAxisDate("bad", false, "ar")).toBe("bad");
  });
});
