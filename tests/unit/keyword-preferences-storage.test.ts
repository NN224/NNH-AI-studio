import { describe, expect, it } from "@jest/globals";
import {
  fromStoredPreferences,
  isEmptyPreferences,
  keywordKey,
  toStoredPreferences,
} from "@/app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/keywords/keyword-storage";

describe("keyword preference storage", () => {
  it("keys choices by keyword text, not list position", () => {
    expect(keywordKey("  Night Club ")).toBe("night club");
  });

  it("round-trips through the database shape", () => {
    const prefs = {
      hiddenKeywords: new Set(["cheap drinks"]),
      tagOverrides: new Map([["cavalli", "relevant" as const]]),
    };
    const restored = fromStoredPreferences(toStoredPreferences(prefs));
    expect(Array.from(restored.hiddenKeywords)).toEqual(["cheap drinks"]);
    expect(restored.tagOverrides.get("cavalli")).toBe("relevant");
    expect(isEmptyPreferences(restored)).toBe(false);
  });
});
