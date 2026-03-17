// lib/ai/tools/posts.ts
// Post creation and publishing tools

import { z } from "zod";
import { tool } from "ai";
import { and, desc, eq, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import { logError } from "@/lib/logger";

const postStates = [
  "LIVE",
  "SCHEDULED",
  "EXPIRED",
  "REJECTED",
  "PROCESSING",
] as const;
const topicTypes = ["STANDARD", "EVENT", "OFFER", "ALERT"] as const;

const getPostsToolSchema = z.object({
  locationId: z.string().uuid(),
  limit: z.number().int().min(1).max(20).default(10).optional(),
  state: z.enum(postStates).optional(),
  topicType: z.enum(topicTypes).optional(),
});

export const DeletePostToolSchema = z.object({
  locationId: z.string().uuid(),
  postId: z.string().uuid(),
});

export const postTools = {
  get_posts: tool({
    description:
      "Get recent Google Business Profile posts for a location, with optional filtering by state or type.",
    inputSchema: getPostsToolSchema,
    execute: async (input) => {
      try {
        const conditions: SQL[] = [eq(posts.locationId, input.locationId)];

        if (input.state !== undefined) {
          conditions.push(eq(posts.state, input.state));
        }
        if (input.topicType !== undefined) {
          conditions.push(eq(posts.topicType, input.topicType));
        }

        const whereClause =
          conditions.length === 1 ? conditions[0] : and(...conditions);

        const items = await db
          .select({
            id: posts.id,
            summary: posts.summary,
            state: posts.state,
            topicType: posts.topicType,
            callToAction: posts.callToAction,
            scheduledAt: posts.scheduledAt,
            createdAt: posts.createdAt,
          })
          .from(posts)
          .where(whereClause)
          .orderBy(desc(posts.createdAt))
          .limit(input.limit ?? 10);

        return {
          success: true,
          locationId: input.locationId,
          posts: items,
          count: items.length,
        };
      } catch (error) {
        logError("[get_posts] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  create_post: tool({
    description: `Preview a Google Business Profile post before publishing. REQUIRES USER APPROVAL.`,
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
        locationId,
        content,
        callToAction,
        data: { locationId, content, callToAction },
        preview: { content, callToAction },
        message:
          "Post preview ready. Review the content, then approve or reject it.",
      };
    },
  }),

  delete_post: tool({
    description:
      "Preview deleting a Google Business Profile post before removing it.",
    inputSchema: DeletePostToolSchema,
    execute: async (input) => {
      try {
        const [post] = await db
          .select({
            summary: posts.summary,
            state: posts.state,
            topicType: posts.topicType,
          })
          .from(posts)
          .where(
            and(
              eq(posts.id, input.postId),
              eq(posts.locationId, input.locationId),
            ),
          )
          .limit(1);

        return {
          success: true,
          message: "Post deletion preview ready. Approve to delete it.",
          preview: {
            summary: post?.summary ?? "Selected post",
            state: post?.state ?? "PROCESSING",
            topicType: post?.topicType ?? "STANDARD",
          },
          action: "execute_delete_post",
          confirmationData: input,
          requiresConfirmation: true,
        };
      } catch (error) {
        logError("[delete_post] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),
};
