import { getDescriptionGap } from "@/lib/overview/description-gap";
import type { ProfileImprovement } from "@/lib/profile/score-calculator";

const task = (id: string, currentValue?: number): ProfileImprovement => ({
  id,
  title: id,
  description: id,
  points: 1,
  priority: "high",
  actionType: "add",
  field: "description",
  currentValue,
});

describe("getDescriptionGap", () => {
  it("returns null when no description task exists", () => {
    expect(getDescriptionGap([task("add-phone")])).toBeNull();
  });
  it("reports a missing description as length 0", () => {
    expect(getDescriptionGap([task("add-description")])).toEqual({ length: 0 });
  });
  it("reports a short description with its length", () => {
    expect(getDescriptionGap([task("expand-description", 80)])).toEqual({
      length: 80,
    });
  });
});
