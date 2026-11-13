import { describe, expect, it } from "@jest/globals";
import {
  decideAccountSyncNotices,
  type AccountSyncRow,
  type AccountNoticeContext,
} from "@/lib/locations/account-sync-notices";

const synced = new Date("2026-11-13T03:12:14Z");
const account = (overrides: Partial<AccountSyncRow>): AccountSyncRow => ({
  id: "a1",
  email: "one@example.com",
  status: "connected",
  lastLocationsSyncAt: synced,
  locationCount: 3,
  ...overrides,
});
const quiet: AccountNoticeContext = {
  hasClaimConflicts: false,
  hasRemovedLocations: false,
  atLocationLimit: false,
};

describe("decideAccountSyncNotices", () => {
  it("lists connected accounts that were never synced as pending", () => {
    const result = decideAccountSyncNotices(
      [
        account({}),
        account({
          id: "a2",
          email: "two@example.com",
          lastLocationsSyncAt: null,
          locationCount: 0,
        }),
      ],
      quiet,
    );
    expect(result.pending).toEqual([{ id: "a2", email: "two@example.com" }]);
    expect(result.empty).toEqual([]);
  });

  it("lists a synced account with no locations as empty when others have locations", () => {
    const result = decideAccountSyncNotices(
      [
        account({}),
        account({ id: "a2", email: "two@example.com", locationCount: 0 }),
      ],
      quiet,
    );
    expect(result.empty).toEqual([{ id: "a2", email: "two@example.com" }]);
    expect(result.pending).toEqual([]);
  });

  it("ignores accounts that are not connected", () => {
    const result = decideAccountSyncNotices(
      [
        account({}),
        account({
          id: "a2",
          status: "expired",
          lastLocationsSyncAt: null,
          locationCount: 0,
        }),
        account({ id: "a3", status: "disconnected", locationCount: 0 }),
      ],
      quiet,
    );
    expect(result).toEqual({ pending: [], empty: [] });
  });

  it("leaves the all-empty case to the page's own empty state", () => {
    const result = decideAccountSyncNotices(
      [account({ locationCount: 0 })],
      quiet,
    );
    expect(result.empty).toEqual([]);
  });

  it.each([
    ["a claim conflict", { hasClaimConflicts: true }],
    ["a removed location", { hasRemovedLocations: true }],
    ["the plan's location limit", { atLocationLimit: true }],
  ])("does not claim an account is empty when %s may explain it", (_, ctx) => {
    const result = decideAccountSyncNotices(
      [account({}), account({ id: "a2", locationCount: 0 })],
      { ...quiet, ...ctx },
    );
    expect(result.empty).toEqual([]);
  });

  it("still shows pending accounts when another notice is active", () => {
    const result = decideAccountSyncNotices(
      [
        account({}),
        account({ id: "a2", lastLocationsSyncAt: null, locationCount: 0 }),
      ],
      {
        hasClaimConflicts: true,
        hasRemovedLocations: true,
        atLocationLimit: true,
      },
    );
    expect(result.pending).toHaveLength(1);
  });
});
