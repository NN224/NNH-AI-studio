import { describe, it, expect, jest } from "@jest/globals";
import type { LocationAttribute } from "@/lib/db/schema";

jest.mock("@/lib/db/inngest-db", () => ({ inngestDb: {} }));
jest.mock("@/lib/db", () => ({ db: {} }));

// Loaded lazily so the db mocks above are in place first.
const loadHelper = async () =>
  (await import("@/lib/inngest/functions/sync-locations")).socialProfilesUpdate;

describe("socialProfilesUpdate", () => {
  it("leaves saved social links alone when the attributes fetch failed", async () => {
    const socialProfilesUpdate = await loadHelper();

    expect(socialProfilesUpdate(null, null)).toEqual({});
  });

  it("writes the fetched links when the attributes fetch succeeded", async () => {
    const socialProfilesUpdate = await loadHelper();
    const links = { facebook: "https://facebook.com/venue" };

    expect(socialProfilesUpdate([] as LocationAttribute[], links)).toEqual({
      socialProfiles: links,
    });
  });

  it("clears links Google no longer reports when the fetch succeeded", async () => {
    const socialProfilesUpdate = await loadHelper();

    expect(socialProfilesUpdate([] as LocationAttribute[], null)).toEqual({
      socialProfiles: null,
    });
  });
});
