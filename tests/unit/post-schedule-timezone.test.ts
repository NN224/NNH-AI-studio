import { describe, expect, it } from "@jest/globals";
import { normalizeScheduledAtForTimezone } from "@/lib/posts/schedule-timezone";

describe("normalizeScheduledAtForTimezone", () => {
  it("returns null for invalid datetime-local strings", () => {
    expect(
      normalizeScheduledAtForTimezone("not-a-date", "Asia/Dubai"),
    ).toBeNull();
  });

  it("converts a Dubai local datetime into UTC correctly", () => {
    expect(
      normalizeScheduledAtForTimezone("2026-03-16T10:30", "Asia/Dubai"),
    ).toBe("2026-03-16T06:30:00.000Z");
  });

  it("keeps UTC timezone datetimes unchanged", () => {
    expect(normalizeScheduledAtForTimezone("2026-03-16T10:30", "UTC")).toBe(
      "2026-03-16T10:30:00.000Z",
    );
  });
});
