// `jest` stays global so next/jest hoists the jest.mock calls below.
import { beforeEach, describe, expect, it } from "@jest/globals";
import {
  executeApprovedAgentToolAction,
  type ApprovedAgentToolActionInput,
} from "@/app/actions/agent-tool-actions";
import { assertQuota, QuotaExceededError } from "@/lib/billing-gate";
import { mockDb } from "../setup";

jest.mock("@/lib/billing-gate", () => {
  const actual = jest.requireActual("@/lib/billing-gate") as Record<
    string,
    unknown
  >;
  return {
    ...actual,
    assertQuota: jest.fn(),
    assertFeature: jest.fn(),
  };
});

jest.mock("@/lib/posts/publish-post", () => ({
  publishLocalPost: jest.fn(),
}));

describe("executeApprovedAgentToolAction", () => {
  const locationId = "550e8400-e29b-41d4-a716-446655440000";
  const entryId = "660e8400-e29b-41d4-a716-446655440000";
  const reviewId = "770e8400-e29b-41d4-a716-446655440000";

  beforeEach(() => {
    jest.clearAllMocks();
    mockDb.select.mockReturnThis();
    mockDb.from.mockReturnThis();
    mockDb.innerJoin.mockReturnThis();
    mockDb.leftJoin.mockReturnThis();
    mockDb.where.mockReturnThis();
    mockDb.limit.mockResolvedValue([]);
  });

  describe("Ownership rejection for non-owned resources", () => {
    it.each<ApprovedAgentToolActionInput>([
      {
        action: "execute_create_post",
        payload: {
          locationId,
          summary: "New update for customers",
        },
      },
      {
        action: "execute_profile_field_update",
        payload: {
          locationId,
          field: "phone",
          value: "+971501234567",
        },
      },
      {
        action: "execute_auto_reply_toggle",
        payload: {
          locationId,
          enabled: true,
          scope: "positive_only",
        },
      },
      {
        action: "execute_review_sync",
        payload: {
          locationId,
        },
      },
      {
        action: "execute_remember_preference",
        payload: {
          locationId,
          preferenceKey: "preferred_tone",
          preferenceValue: "friendly",
        },
      },
      {
        action: "execute_save_brand_dna",
        payload: {
          locationId,
          businessType: "Restaurant",
        },
      },
      {
        action: "execute_add_knowledge_entry",
        payload: {
          locationId,
          question: "Do you offer delivery?",
          answer: "Yes, via our app.",
        },
      },
      {
        action: "execute_update_location_attributes",
        payload: {
          locationId,
          attributes: [
            {
              name: "has_wheelchair_accessible_entrance",
              valueType: "BOOL",
              values: [true],
            },
          ],
        },
      },
      {
        action: "execute_sync_location_to_google",
        payload: {
          locationId,
        },
      },
      {
        action: "execute_update_knowledge_entry",
        payload: {
          entryId,
          question: "Updated question?",
          answer: "Updated answer.",
        },
      },
      {
        action: "execute_reply_to_review",
        payload: {
          reviewId,
          replyText: "Thanks for visiting!",
        },
      },
      {
        action: "reply_to_review",
        payload: {
          reviewId,
          replyText: "Thanks for visiting!",
        },
      },
    ])("rejects $action when ownership check fails", async (actionInput) => {
      const result = await executeApprovedAgentToolAction(actionInput);

      expect(result.success).toBe(false);
      expect(result.error).toMatch(/unauthorized|not found/i);
    });
  });

  describe("Quota enforcement for execute_create_post", () => {
    it("refuses create_post when postsPerMonth quota is exhausted", async () => {
      mockDb.limit
        .mockResolvedValueOnce([{ accountId: "acc-1" }])
        .mockResolvedValueOnce([{ profileId: "test-user-id" }]);

      (
        assertQuota as jest.MockedFunction<typeof assertQuota>
      ).mockRejectedValueOnce(
        new QuotaExceededError({
          quota: "postsPerMonth",
          limit: 10,
          used: 10,
          currentPlan: "free",
        }),
      );

      const result = await executeApprovedAgentToolAction({
        action: "execute_create_post",
        payload: {
          locationId,
          summary: "Exceeds quota post",
        },
      });

      expect(result.success).toBe(false);
      expect(result.code).toBe("QUOTA_EXCEEDED");
      expect(result.quota).toBe("postsPerMonth");
      expect(assertQuota).toHaveBeenCalledWith("test-user-id", "postsPerMonth");
    });
  });

  describe("Dropped and unknown actions rejection", () => {
    const droppedOrUnknownActions = [
      {
        name: "execute_location_update",
        input: {
          action: "execute_location_update",
          payload: { locationId, description: "New description" },
        },
      },
      {
        name: "execute_notification_preferences_update",
        input: {
          action: "execute_notification_preferences_update",
          payload: { locationId, emailEnabled: true },
        },
      },
      {
        name: "execute_mark_notification_read",
        input: {
          action: "execute_mark_notification_read",
          payload: { notificationId: "880e8400-e29b-41d4-a716-446655440000" },
        },
      },
      {
        name: "execute_mark_all_notifications_read",
        input: {
          action: "execute_mark_all_notifications_read",
          payload: { locationId },
        },
      },
      {
        name: "execute_create_internal_ticket",
        input: {
          action: "execute_create_internal_ticket",
          payload: {
            reviewId,
            title: "Issue",
            description: "Follow up with customer",
          },
        },
      },
      {
        name: "execute_mark_pattern_addressed",
        input: {
          action: "execute_mark_pattern_addressed",
          payload: { patternId: "990e8400-e29b-41d4-a716-446655440000" },
        },
      },
      {
        name: "execute_delete_knowledge_entry",
        input: {
          action: "execute_delete_knowledge_entry",
          payload: { entryId },
        },
      },
      {
        name: "execute_save_report_settings",
        input: {
          action: "execute_save_report_settings",
          payload: {
            locationId,
            isActive: true,
            recipients: ["user@example.com"],
            frequency: "weekly",
          },
        },
      },
      {
        name: "unknown_random_action",
        input: {
          action: "unknown_random_action",
          payload: { foo: "bar" },
        },
      },
    ];

    it.each(droppedOrUnknownActions)(
      "rejects schema validation for $name",
      async ({ input }) => {
        const result = await executeApprovedAgentToolAction(
          input as unknown as ApprovedAgentToolActionInput,
        );

        expect(result.success).toBe(false);
        expect(result.error).toBe("Invalid input");
      },
    );
  });
});
