import { describe, expect, it } from "@jest/globals";
import {
  decideLocationOwnership,
  type ExistingLocationOwner,
} from "@/lib/locations/claim-guard";

const lastSync = new Date("2026-11-13T04:00:00Z");
const syncing = { accountId: "acc-dxbnights", profileId: "profile-1" };
const owner = (
  overrides: Partial<ExistingLocationOwner>,
): ExistingLocationOwner => ({
  profileId: "profile-1",
  accountId: "acc-nightclub",
  status: "connected",
  lastLocationsSyncAt: lastSync,
  lastSeenOnGoogleAt: lastSync,
  ...overrides,
});

describe("decideLocationOwnership", () => {
  it("inserts a location nobody has", () => {
    expect(decideLocationOwnership(null, syncing)).toBe("new");
  });

  it("records a conflict when another profile manages it", () => {
    expect(
      decideLocationOwnership(owner({ profileId: "profile-2" }), syncing),
    ).toBe("conflict");
  });

  it("records a conflict for another profile even when its owner is gone", () => {
    expect(
      decideLocationOwnership(
        owner({ profileId: "profile-2", status: "disconnected" }),
        syncing,
      ),
    ).toBe("conflict");
  });

  it("updates a location the syncing account owns", () => {
    expect(
      decideLocationOwnership(
        owner({ accountId: syncing.accountId, status: "expired" }),
        syncing,
      ),
    ).toBe("own");
  });

  it("leaves a location to another connected account that saw it in its last sync", () => {
    expect(decideLocationOwnership(owner({}), syncing)).toBe("leave");
  });

  it("leaves it when the owner saw it after its last full sync (single-location refresh)", () => {
    expect(
      decideLocationOwnership(
        owner({ lastSeenOnGoogleAt: new Date("2026-11-13T05:00:00Z") }),
        syncing,
      ),
    ).toBe("leave");
  });

  it.each(["disconnected", "expired"] as const)(
    "takes over from an owner whose account is %s",
    (status) => {
      expect(decideLocationOwnership(owner({ status }), syncing)).toBe(
        "take-over",
      );
    },
  );

  it("takes over when the owner finished a full sync after it last saw the location", () => {
    expect(
      decideLocationOwnership(
        owner({ lastSeenOnGoogleAt: new Date("2026-11-13T03:00:00Z") }),
        syncing,
      ),
    ).toBe("take-over");
  });

  it("does not take over when the last-seen date is unknown", () => {
    expect(
      decideLocationOwnership(owner({ lastSeenOnGoogleAt: null }), syncing),
    ).toBe("leave");
  });

  it("does not take over before the owner finished any full sync", () => {
    expect(
      decideLocationOwnership(
        owner({
          lastLocationsSyncAt: null,
          lastSeenOnGoogleAt: new Date("2026-11-01T00:00:00Z"),
        }),
        syncing,
      ),
    ).toBe("leave");
  });
});
