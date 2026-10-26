import { describe, expect, test } from "@jest/globals";
import {
  gapCounts,
  sectionForHash,
} from "@/app/(dashboard)/dashboard/locations/[id]/profile/_components/hub/sections";

describe("profile hub sections", () => {
  test("old deep links map to their section", () => {
    expect(sectionForHash("#description")).toBe("description");
    expect(sectionForHash("#hours")).toBe("hours");
    expect(sectionForHash("#photos")).toBe("photos");
    expect(sectionForHash("#attributes")).toBe("attributes");
    expect(sectionForHash("#info")).toBe("basic-info");
    expect(sectionForHash("#nope")).toBeNull();
    expect(sectionForHash("")).toBeNull();
  });

  test("gaps are counted under the editor that fixes them", () => {
    const gap = (
      id: string,
      field: Parameters<typeof gapCounts>[0][number]["field"],
    ) => ({
      id,
      field,
      severity: "important" as const,
      why: "",
    });
    expect(
      gapCounts([
        gap("phone", "phone"),
        gap("website", "website"),
        gap("hours", "hours"),
      ]),
    ).toEqual({
      "basic-info": 2,
      hours: 1,
    });
  });
});
