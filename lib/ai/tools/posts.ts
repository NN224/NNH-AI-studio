// lib/ai/tools/posts.ts
// Post creation and publishing tools

import { z } from "zod";
import { tool } from "ai";
import { createPostAction } from "@/app/actions/posts";

export const postTools = {
  create_post: tool({
    description: `Preview a Google Business Profile post before publishing.
REQUIRES USER APPROVAL - This tool ONLY shows a preview.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      content: z.string().max(1500).describe("Post content"),
      callToAction: z
        .enum(["BOOK", "ORDER", "LEARN_MORE", "SIGN_UP", "CALL"])
        .optional(),
    }),
    execute: async (input) => {
      const { locationId, content, callToAction } = input;
      return {
        success: true,
        requiresConfirmation: true,
        action: "create_post",
        data: { locationId, content, callToAction },
        preview: { content, callToAction },
        message: "Post preview ready. Say 'yes' to publish.",
      };
    },
  }),

  execute_post: tool({
    description: `Publish a post to Google Business Profile. ONLY use after user confirms.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      content: z.string().max(1500).describe("Post content"),
      callToAction: z
        .enum(["BOOK", "ORDER", "LEARN_MORE", "SIGN_UP", "CALL"])
        .optional(),
    }),
    execute: async (input) => {
      const { locationId, content, callToAction } = input;
      try {
        const result = await createPostAction({
          locationId,
          summary: content,
          topicType: "STANDARD",
          callToAction: callToAction ? { actionType: callToAction } : undefined,
        });
        if (!result.success) {
          return {
            success: false,
            message: result.error || "Failed to publish post",
          };
        }
        return {
          success: true,
          message: "Post published!",
          postId: result.data?.post?.id,
        };
      } catch (error) {
        console.error("[execute_post] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),
};
