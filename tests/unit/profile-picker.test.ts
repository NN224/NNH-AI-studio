import { describe, expect, it } from "@jest/globals";
import {
  isProfileSelectable,
  roomLeft,
  toPickerProfile,
  validateImportSelection,
  type PickerProfile,
} from "@/lib/locations/profile-picker";

const PROFILE = "profile-1";

const listed = (
  googleLocationId: string,
  overrides: Partial<PickerProfile> = {},
): PickerProfile => ({
  googleLocationId,
  title: googleLocationId,
  address: null,
  category: null,
  isLive: true,
  state: "available",
  ...overrides,
});

describe("toPickerProfile (state of a listed profile)", () => {
  const loc = {
    name: "locations/1",
    title: "AVENUE",
    storefrontAddress: {
      addressLines: ["Jumeirah Beach Road"],
      locality: "Dubai",
    },
    categories: { primaryCategory: { displayName: "Night club" } },
    metadata: { hasVoiceOfMerchant: true },
  };

  it("is available when no NNH customer has it", () => {
    expect(toPickerProfile(loc, undefined, PROFILE)).toEqual({
      googleLocationId: "locations/1",
      title: "AVENUE",
      address: "Jumeirah Beach Road, Dubai",
      category: "Night club",
      isLive: true,
      state: "available",
    });
  });

  it("is imported when it is already a location of this customer", () => {
    expect(toPickerProfile(loc, PROFILE, PROFILE).state).toBe("imported");
  });

  it("is managed elsewhere when another customer has it", () => {
    expect(toPickerProfile(loc, "profile-2", PROFILE).state).toBe(
      "managed_elsewhere",
    );
  });

  it("reads a profile without voice of merchant as not live", () => {
    expect(
      toPickerProfile({ ...loc, metadata: {} }, undefined, PROFILE).isLive,
    ).toBe(false);
  });
});

describe("roomLeft", () => {
  it("is null on an unlimited plan", () => {
    expect(roomLeft(null, 40)).toBeNull();
  });
  it("never goes below zero", () => {
    expect(roomLeft(1, 3)).toBe(0);
    expect(roomLeft(3, 1)).toBe(2);
  });
});

describe("isProfileSelectable (checkbox enabled)", () => {
  const free = { selected: false, liveSelected: 0, room: 1 };

  it("disables imported and managed-elsewhere rows", () => {
    expect(isProfileSelectable(listed("a", { state: "imported" }), free)).toBe(
      false,
    );
    expect(
      isProfileSelectable(listed("a", { state: "managed_elsewhere" }), free),
    ).toBe(false);
  });

  it("disables further live rows once the room is used", () => {
    const used = { selected: false, liveSelected: 1, room: 1 };
    expect(isProfileSelectable(listed("a"), free)).toBe(true);
    expect(isProfileSelectable(listed("a"), used)).toBe(false);
  });

  it("keeps a chosen row enabled so it can be unchosen", () => {
    expect(
      isProfileSelectable(listed("a"), {
        selected: true,
        liveSelected: 1,
        room: 1,
      }),
    ).toBe(true);
  });

  it("keeps not-live rows enabled: they never count toward the cap", () => {
    expect(
      isProfileSelectable(listed("a", { isLive: false }), {
        selected: false,
        liveSelected: 5,
        room: 0,
      }),
    ).toBe(true);
  });

  it("never limits an unlimited plan", () => {
    expect(
      isProfileSelectable(listed("a"), {
        selected: false,
        liveSelected: 99,
        room: null,
      }),
    ).toBe(true);
  });
});

describe("validateImportSelection (import action)", () => {
  const listings = new Map<string, readonly PickerProfile[] | null>([
    ["acc-1", [listed("a"), listed("b"), listed("c", { isLive: false })]],
    [
      "acc-2",
      [
        listed("a"),
        listed("d", { state: "imported" }),
        listed("e", { state: "managed_elsewhere" }),
      ],
    ],
    ["acc-3", null],
  ]);
  const owned = new Set(["acc-1", "acc-2", "acc-3"]);
  const valid = (
    selections: Array<{ accountId: string; googleLocationIds: string[] }>,
    room: number | null = null,
  ) =>
    validateImportSelection({
      selections,
      ownedAccountIds: owned,
      listings,
      room,
    });

  it("refuses an account the customer does not own", () => {
    expect(valid([{ accountId: "acc-9", googleLocationIds: ["a"] }])).toEqual({
      ok: false,
      error: "account_not_owned",
    });
  });

  it("refuses when the account's fresh listing failed", () => {
    expect(valid([{ accountId: "acc-3", googleLocationIds: ["a"] }])).toEqual({
      ok: false,
      error: "account_unavailable",
    });
  });

  it("accepts a profile the customer already has: nothing left to import", () => {
    // The account's first sync imports its only profile while the picker
    // still lists it; choosing it then must not be an error.
    expect(valid([{ accountId: "acc-2", googleLocationIds: ["d"] }])).toEqual({
      ok: true,
      byAccount: [],
      alreadyImported: 1,
    });
    expect(
      valid([{ accountId: "acc-2", googleLocationIds: ["a", "d"] }]),
    ).toEqual({
      ok: true,
      byAccount: [{ accountId: "acc-2", googleLocationIds: ["a"] }],
      alreadyImported: 1,
    });
  });

  it("refuses a profile managed elsewhere or not in the account", () => {
    expect(valid([{ accountId: "acc-2", googleLocationIds: ["e"] }])).toEqual({
      ok: false,
      error: "not_available",
    });
    expect(valid([{ accountId: "acc-1", googleLocationIds: ["zzz"] }])).toEqual(
      { ok: false, error: "not_available" },
    );
  });

  it("enforces the cap on live choices only", () => {
    expect(
      valid([{ accountId: "acc-1", googleLocationIds: ["a", "b"] }], 1),
    ).toEqual({ ok: false, error: "over_limit" });
    expect(
      valid([{ accountId: "acc-1", googleLocationIds: ["a", "c"] }], 1),
    ).toEqual({
      ok: true,
      byAccount: [{ accountId: "acc-1", googleLocationIds: ["a", "c"] }],
      alreadyImported: 0,
    });
  });

  it("imports a profile seen in two accounts once, from the first", () => {
    expect(
      valid(
        [
          { accountId: "acc-1", googleLocationIds: ["a"] },
          { accountId: "acc-2", googleLocationIds: ["a"] },
        ],
        1,
      ),
    ).toEqual({
      ok: true,
      byAccount: [{ accountId: "acc-1", googleLocationIds: ["a"] }],
      alreadyImported: 0,
    });
  });

  it("refuses an empty selection", () => {
    expect(valid([{ accountId: "acc-1", googleLocationIds: [] }])).toEqual({
      ok: false,
      error: "empty",
    });
  });
});
