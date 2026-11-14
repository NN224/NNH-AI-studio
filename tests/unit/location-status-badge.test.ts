import { getStatusBadge } from "@/app/(dashboard)/dashboard/locations/_components/command-center-card/helpers";

const t = (key: string): string => key;

describe("getStatusBadge", () => {
  it("does not call a profile with no reviews yet low rated", () => {
    expect(getStatusBadge(0, 0, 92, t).label).toBe("status_all_good");
  });

  it("flags a real rating under 3.5", () => {
    expect(getStatusBadge(0, 3.2, 92, t).label).toBe("status_low_rating");
  });
});
