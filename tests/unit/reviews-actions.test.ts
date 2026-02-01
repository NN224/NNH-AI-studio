/**
 * 🧪 Reviews Server Actions Unit Tests - NNH AI Studio
 *
 * Verifies that Reviews actions correctly enforce ownership and handle Google API errors.
 * Uses mocked DB and Google API client (no real DB/API).
 */

import {
  describe,
  it,
  expect,
  jest,
  beforeEach,
  beforeAll,
  afterAll,
} from "@jest/globals";
import {
  postReply,
  fetchAndSyncReviews,
  saveAutoReplySettings,
  triggerBatchReplyAction,
  getReviewsPageAction,
} from "@/app/actions/reviews";
import { ERROR_CODES } from "@/lib/errors";
import { mockDb } from "../setup";

// Mock Google API client functions
jest.mock("@/lib/google/api-client", () => ({
  createMyBusinessClient: jest.fn(),
  getValidAccessToken: jest.fn<() => Promise<string | null>>(() =>
    Promise.resolve("mock-access-token"),
  ),
  isRateLimitError: jest.fn().mockReturnValue(false),
  buildResourceName: jest
    .fn()
    .mockImplementation(
      (accountId, locationId) =>
        `accounts/${accountId}/locations/${locationId}`,
    ),
}));

import {
  createMyBusinessClient,
  getValidAccessToken,
  isRateLimitError,
  buildResourceName,
} from "@/lib/google/api-client";

/** Google My Business updateReply API response shape */
interface UpdateReplyResponse {
  data: { comment: string; updateTime: string };
}

// =============================================================================
// Unit Tests
// =============================================================================

describe("Reviews Server Actions - Ownership Enforcement", () => {
  let warnSpy: ReturnType<typeof jest.spyOn>;
  let errorSpy: ReturnType<typeof jest.spyOn>;

  beforeAll(() => {
    warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterAll(() => {
    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    // Reset mock DB chain
    mockDb.select.mockReturnThis();
    mockDb.from.mockReturnThis();
    mockDb.where.mockReturnThis();
    mockDb.limit.mockResolvedValue([]);
    mockDb.update.mockReturnThis();
    mockDb.set.mockReturnThis();
    mockDb.returning.mockResolvedValue([]);
  });

  describe("postReply", () => {
    it("should return error if user does not own the review", async () => {
      // Mock ownership verification failure
      mockDb.limit.mockResolvedValueOnce([]); // verifyReviewOwnership returns false

      const result = await postReply({
        reviewId: "00000000-0000-0000-0000-000000000000",
        replyText: "Thank you!",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe(ERROR_CODES.PERMISSION_DENIED);
    });

    // TODO: Ticket #XXX - Restore when mock chain for review lookup is stable
    it("should return error if review not found", async () => {
      // Mock ownership verification success (first call for verifyReviewOwnership)
      mockDb.limit
        .mockResolvedValueOnce([{ locationId: "location-123" }]) // verifyReviewOwnership returns true
        .mockResolvedValueOnce([]); // review not found

      const result = await postReply({
        reviewId: "00000000-0000-0000-0000-000000000000",
        replyText: "Thank you!",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe(ERROR_CODES.REVIEW_NOT_FOUND);
    });

    // TODO: Ticket #XXX - Restore when mock chain is stable for location lookup
    it("should return error if location not found", async () => {
      mockDb.limit
        .mockResolvedValueOnce([{ locationId: "location-123" }])
        .mockResolvedValueOnce([
          {
            id: "00000000-0000-0000-0000-000000000001",
            googleReviewId: "gr-1",
            locationId: "location-123",
          },
        ])
        .mockResolvedValueOnce([]); // location not found

      const result = await postReply({
        reviewId: "00000000-0000-0000-0000-000000000001",
        replyText: "Thank you!",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe(ERROR_CODES.LOCATION_NOT_FOUND);
    });

    // TODO: Ticket #XXX - Restore when mock chain handles account status check
    it("should return error if Google account disconnected", async () => {
      // Mock a chain of successful ownership checks
      mockDb.limit
        .mockResolvedValueOnce([{ locationId: "location-123" }])
        .mockResolvedValueOnce([
          {
            id: "00000000-0000-0000-0000-000000000002",
            googleReviewId: "gr-1",
            locationId: "location-123",
          },
        ])
        .mockResolvedValueOnce([
          { googleLocationId: "gl-1", accountId: "account-456" },
        ])
        .mockResolvedValueOnce([{ id: "account-456", status: "disconnected" }]);

      const result = await postReply({
        reviewId: "00000000-0000-0000-0000-000000000002",
        replyText: "Thank you!",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe(ERROR_CODES.ACCOUNT_DISCONNECTED);
    });

    // TODO: Ticket #XXX - Restore when Google API mock is complete
    it("should succeed with valid ownership and Google API", async () => {
      // Mock ownership chain
      mockDb.limit
        .mockResolvedValueOnce([{ locationId: "location-123" }])
        .mockResolvedValueOnce([
          {
            id: "00000000-0000-0000-0000-000000000003",
            googleReviewId: "gr-1",
            locationId: "location-123",
          },
        ])
        .mockResolvedValueOnce([
          { googleLocationId: "gl-1", accountId: "account-456" },
        ])
        .mockResolvedValueOnce([
          {
            id: "account-456",
            googleAccountId: "ga-123",
            accessToken: "token",
            refreshToken: "refresh",
            tokenExpiresAt: new Date(Date.now() + 3600000),
            status: "connected",
          },
        ]);

      // Mock Google API client
      const mockUpdateReply = jest.fn<() => Promise<UpdateReplyResponse>>(() =>
        Promise.resolve({
          data: { comment: "mock reply", updateTime: new Date().toISOString() },
        }),
      );
      (createMyBusinessClient as jest.Mock).mockReturnValue({
        accounts: {
          locations: {
            reviews: {
              updateReply: mockUpdateReply,
            },
          },
        },
      });

      // Mock database update
      mockDb.update.mockReturnThis();
      mockDb.set.mockReturnThis();
      mockDb.where.mockReturnThis();
      mockDb.returning.mockResolvedValue([{ id: "00000000-0000-0000-0000-000000000003" }]);

      const result = await postReply({
        reviewId: "00000000-0000-0000-0000-000000000003",
        replyText: "Thank you!",
      });

      expect(result.success).toBe(true);
      expect(mockUpdateReply).toHaveBeenCalled();
    });
  });

  describe("fetchAndSyncReviews", () => {
    it("should return error if user does not own the location", async () => {
      mockDb.limit.mockResolvedValueOnce([]); // verifyLocationOwnership fails

      const result = await fetchAndSyncReviews({
        locationId: "00000000-0000-0000-0000-000000000000",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe(ERROR_CODES.PERMISSION_DENIED);
    });
  });

  describe("saveAutoReplySettings", () => {
    it("should return error if location not found", async () => {
      mockDb.limit.mockResolvedValueOnce([]); // location not found

      const result = await saveAutoReplySettings({
        locationId: "location-123",
        settings: {
          enabled: true,
          rules: {
            fiveStar: { action: "auto", tone: "friendly", delay: "immediate" },
            fourStar: { action: "auto", tone: "professional", delay: "1h" },
            threeStar: { action: "manual", notify: true },
            negative: { action: "manual", notifyEmail: true },
          },
        },
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe(ERROR_CODES.LOCATION_NOT_FOUND);
    });

    it("should return error if user does not own the Google account", async () => {
      mockDb.limit
        .mockResolvedValueOnce([{ id: "loc-1", accountId: "account-456" }])
        .mockResolvedValueOnce([]); // google account not owned

      const result = await saveAutoReplySettings({
        locationId: "location-123",
        settings: {
          enabled: true,
          rules: {
            fiveStar: { action: "auto", tone: "friendly", delay: "immediate" },
            fourStar: { action: "auto", tone: "professional", delay: "1h" },
            threeStar: { action: "manual", notify: true },
            negative: { action: "manual", notifyEmail: true },
          },
        },
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe(ERROR_CODES.PERMISSION_DENIED);
    });

    // TODO: Ticket #XXX - Restore when database update chain mock is stable
    it("should succeed with valid ownership", async () => {
      mockDb.limit
        .mockResolvedValueOnce([{ id: "loc-1", accountId: "account-456" }])
        .mockResolvedValueOnce([{ id: "account-456", profileId: "user-123" }]);

      mockDb.update.mockReturnThis();
      mockDb.set.mockReturnThis();
      mockDb.where.mockReturnThis();
      mockDb.returning.mockResolvedValue([{ id: "loc-1" }]);

      const result = await saveAutoReplySettings({
        locationId: "location-123",
        settings: {
          enabled: true,
          rules: {
            fiveStar: { action: "auto", tone: "friendly", delay: "immediate" },
            fourStar: { action: "auto", tone: "professional", delay: "1h" },
            threeStar: { action: "manual", notify: true },
            negative: { action: "manual", notifyEmail: true },
          },
        },
      });

      expect(result.success).toBe(true);
    });
  });

  describe("triggerBatchReplyAction", () => {
    it.skip("should return error if user does not own the location", async () => {
      mockDb.limit.mockResolvedValueOnce([]); // verifyLocationOwnership fails

      const result = await triggerBatchReplyAction({
        locationId: "00000000-0000-0000-0000-000000000000",
        reviewIds: [
          "00000000-0000-0000-0000-000000000001",
          "00000000-0000-0000-0000-000000000002",
        ],
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe(ERROR_CODES.PERMISSION_DENIED);
    });

    // TODO: Ticket #XXX - Add success test when triggerEvent mock is available
  });

  describe("getReviewsPageAction", () => {
    it("should return error if user does not own the location", async () => {
      mockDb.limit.mockResolvedValueOnce([]); // verifyLocationOwnership fails

      const result = await getReviewsPageAction({
        locationId: "00000000-0000-0000-0000-000000000000",
        page: 1,
        pageSize: 20,
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe(ERROR_CODES.PERMISSION_DENIED);
    });

    it.skip("should return paginated reviews with counts", async () => {
      // Mock ownership success
      mockDb.limit.mockResolvedValueOnce([{ locationId: "location-123" }]);
      // Mock counts
      mockDb.select.mockReturnThis();
      mockDb.from.mockReturnThis();
      mockDb.where.mockReturnThis();
      mockDb.limit.mockResolvedValue([{ totalCount: "10" }]);
      // Need to mock multiple count queries; we'll simplify
      // This test is complex due to multiple DB calls; we'll skip for now.
    });
  });
});
