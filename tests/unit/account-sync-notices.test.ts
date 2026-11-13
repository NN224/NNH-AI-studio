import { describe, expect, it } from "@jest/globals";
import {
  decideAccountSyncNotices,
  type AccountSyncRow,
} from "@/lib/locations/account-sync-notices";

const synced = new Date("2026-11-13T03:12:14Z");
const account = (overrides: Partial<AccountSyncRow>): AccountSyncRow => ({
  id: "a1",
  email: "one@example.com",
  status: "connected",
  lastLocationsSyncAt: synced,
  lastSyncLocationCount: 3,
  lastSyncUnimportedCount: 0,
  locationCount: 3,
  ...overrides,
});

describe("decideAccountSyncNotices", () => {
  it("lists connected accounts that were never synced as pending", () => {
    const result = decideAccountSyncNotices(
      [
        account({}),
        account({
          id: "a2",
          email: "two@example.com",
          lastLocationsSyncAt: null,
          lastSyncLocationCount: null,
        }),
      ],
      3,
    );
    expect(result.pending).toEqual([{ id: "a2", email: "two@example.com" }]);
    expect(result.empty).toEqual([]);
  });

  it("lists a synced account Google returned no location for as empty", () => {
    const result = decideAccountSyncNotices(
      [
        account({}),
        account({
          id: "a2",
          email: "two@example.com",
          lastSyncLocationCount: 0,
        }),
      ],
      3,
    );
    expect(result.empty).toEqual([{ id: "a2", email: "two@example.com" }]);
    expect(result.pending).toEqual([]);
  });

  it("does not call an account empty when its locations are owned by another account", () => {
    // Google returned 2 shared locations for a2; a1 owns them.
    const result = decideAccountSyncNotices(
      [account({}), account({ id: "a2", lastSyncLocationCount: 2 })],
      3,
    );
    expect(result.empty).toEqual([]);
  });

  it("says nothing while the count is unknown (synced before it was recorded)", () => {
    const result = decideAccountSyncNotices(
      [account({}), account({ id: "a2", lastSyncLocationCount: null })],
      3,
    );
    expect(result).toEqual({
      pending: [],
      empty: [],
      unimported: [],
      notConnected: [],
    });
  });

  it("ignores accounts that are not connected and hold no profile", () => {
    const result = decideAccountSyncNotices(
      [
        account({}),
        account({
          id: "a2",
          status: "expired",
          lastLocationsSyncAt: null,
          lastSyncLocationCount: 0,
          locationCount: 0,
        }),
        account({
          id: "a3",
          status: "disconnected",
          lastSyncLocationCount: 0,
          locationCount: 0,
        }),
      ],
      3,
    );
    expect(result).toEqual({
      pending: [],
      empty: [],
      unimported: [],
      notConnected: [],
    });
  });

  it("leaves the no-locations case to the page's own empty state", () => {
    const result = decideAccountSyncNotices(
      [account({ lastSyncLocationCount: 0 })],
      0,
    );
    expect(result.empty).toEqual([]);
  });

  it("still shows pending accounts when the profile has no locations", () => {
    const result = decideAccountSyncNotices(
      [account({ lastLocationsSyncAt: null, lastSyncLocationCount: null })],
      0,
    );
    expect(result.pending).toHaveLength(1);
  });

  it("lists synced accounts with profiles not imported, with their count", () => {
    const result = decideAccountSyncNotices(
      [
        account({ lastSyncUnimportedCount: 4 }),
        account({
          id: "a2",
          email: "two@example.com",
          lastSyncUnimportedCount: null,
        }),
        account({
          id: "a3",
          email: "three@example.com",
          status: "expired",
          lastSyncUnimportedCount: 2,
        }),
        account({
          id: "a4",
          email: "four@example.com",
          lastLocationsSyncAt: null,
          lastSyncUnimportedCount: 5,
        }),
      ],
      0,
    );
    expect(result.unimported).toEqual([
      { id: "a1", email: "one@example.com", count: 4 },
    ]);
  });

  it("lists accounts that are not connected and still hold profiles", () => {
    const result = decideAccountSyncNotices(
      [
        account({}),
        account({
          id: "a2",
          email: "two@example.com",
          status: "disconnected",
          locationCount: 2,
        }),
        account({
          id: "a3",
          email: "three@example.com",
          status: "expired",
          locationCount: 1,
        }),
        account({
          id: "a4",
          email: "four@example.com",
          status: "disconnected",
          locationCount: 0,
        }),
      ],
      6,
    );
    expect(result.notConnected).toEqual([
      { id: "a2", email: "two@example.com", count: 2 },
      { id: "a3", email: "three@example.com", count: 1 },
    ]);
    // A disconnected account's old sync numbers raise no other notice.
    expect(result.unimported).toEqual([]);
    expect(result.empty).toEqual([]);
  });
});
