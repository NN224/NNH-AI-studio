import { describe, expect, it } from "@jest/globals";
import { agentTools } from "@/lib/ai/tools";

type PreviewToolResult = {
  action?: unknown;
  preview?: unknown;
  requiresConfirmation?: unknown;
  requiresApproval?: unknown;
  confirmationData?: unknown;
  data?: unknown;
};

type ExecutableTool = {
  execute: (input: Record<string, unknown>) => Promise<PreviewToolResult>;
};

const uuid = "11111111-1111-1111-1111-111111111111";
const secondUuid = "22222222-2222-2222-2222-222222222222";

const previewTools: Array<{
  toolName: keyof typeof agentTools;
  expectedAction: string;
  input: Record<string, unknown>;
}> = [
  {
    toolName: "reply_to_review",
    expectedAction: "reply_to_review",
    input: { reviewId: uuid, replyText: "Thanks for the review." },
  },
  {
    toolName: "create_post",
    expectedAction: "create_post",
    input: {
      locationId: uuid,
      content: "New seasonal offer",
      callToAction: "BOOK",
    },
  },
  {
    toolName: "delete_post",
    expectedAction: "execute_delete_post",
    input: { locationId: uuid, postId: secondUuid },
  },
  {
    toolName: "update_profile_field",
    expectedAction: "execute_profile_field_update",
    input: { locationId: uuid, field: "phone", value: "+971500000000" },
  },
  {
    toolName: "update_location_info",
    expectedAction: "execute_location_update",
    input: { locationId: uuid, description: "Updated description" },
  },
  {
    toolName: "remember_preference",
    expectedAction: "execute_remember_preference",
    input: {
      locationId: uuid,
      preferenceKey: "preferred_language",
      preferenceValue: "arabic",
    },
  },
  {
    toolName: "sync_reviews_from_google",
    expectedAction: "execute_review_sync",
    input: { locationId: uuid },
  },
  {
    toolName: "toggle_auto_reply_setting",
    expectedAction: "execute_auto_reply_toggle",
    input: { locationId: uuid, enabled: true, scope: "positive_only" },
  },
  {
    toolName: "update_brand_dna",
    expectedAction: "execute_save_brand_dna",
    input: { locationId: uuid, businessType: "Dental Clinic" },
  },
  {
    toolName: "add_knowledge_entry",
    expectedAction: "execute_add_knowledge_entry",
    input: {
      locationId: uuid,
      question: "Do you accept walk-ins?",
      answer: "Yes, based on availability.",
    },
  },
  {
    toolName: "update_knowledge_entry",
    expectedAction: "execute_update_knowledge_entry",
    input: {
      entryId: secondUuid,
      question: "Do you accept walk-ins?",
      answer: "Yes, based on daily availability.",
    },
  },
  {
    toolName: "add_tracked_keyword",
    expectedAction: "execute_add_tracked_keyword",
    input: { locationId: uuid, keyword: "dental clinic dubai" },
  },
  {
    toolName: "add_competitor",
    expectedAction: "execute_add_competitor",
    input: { locationId: uuid, placeId: "places/123", name: "Nearby Dental" },
  },
  {
    toolName: "update_report_settings",
    expectedAction: "execute_save_report_settings",
    input: {
      locationId: uuid,
      isActive: true,
      recipients: ["owner@example.com"],
      frequency: "weekly",
    },
  },
  {
    toolName: "update_location_attributes",
    expectedAction: "execute_update_location_attributes",
    input: {
      locationId: uuid,
      attributes: [
        {
          name: "wheelchair_accessible_entrance",
          valueType: "BOOL",
          values: [true],
        },
      ],
    },
  },
  {
    toolName: "setup_geo_grid",
    expectedAction: "execute_setup_geo_grid",
    input: {
      locationId: uuid,
      keyword: "dental clinic dubai",
      gridSize: 5,
      radiusKm: 5,
      checkFrequency: "weekly",
    },
  },
  {
    toolName: "run_geo_grid_check",
    expectedAction: "execute_run_geo_grid_check",
    input: {
      locationId: uuid,
      keyword: "dental clinic dubai",
    },
  },
  {
    toolName: "sync_location_to_google",
    expectedAction: "execute_sync_location_to_google",
    input: { locationId: uuid },
  },
];

describe("agent approval-first tools", () => {
  it.each(previewTools)(
    "$toolName returns an approval payload instead of executing immediately",
    async ({ toolName, expectedAction, input }) => {
      const tool = agentTools[toolName] as unknown as ExecutableTool;
      const result = await tool.execute(input);
      const approvalPayload =
        result.confirmationData !== undefined
          ? result.confirmationData
          : result.data;

      expect(result.action).toBe(expectedAction);
      expect(result.preview).toBeDefined();
      expect(approvalPayload).toBeDefined();
      expect(
        result.requiresConfirmation === true ||
          result.requiresApproval === true,
      ).toBe(true);
    },
  );
});
