import { describe, expect, it } from "@jest/globals";
import { canClaimExistingLocation } from "@/lib/locations/claim-guard";

describe("canClaimExistingLocation", () => {
  const syncingProfileId = "user-profile-123";

  it("allows claiming when there is no existing owner", () => {
    expect(canClaimExistingLocation(null, syncingProfileId)).toBe(true);
  });

  it("allows claiming when the existing owner is the same profile", () => {
    expect(canClaimExistingLocation(syncingProfileId, syncingProfileId)).toBe(
      true,
    );
  });

  it("denies claiming when the location is owned by a different profile", () => {
    expect(
      canClaimExistingLocation("other-profile-456", syncingProfileId),
    ).toBe(false);
  });
});
