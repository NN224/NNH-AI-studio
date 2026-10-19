// lib/ai/tools/posts.ts
// Post management tools for Google Business Profile

import { z } from "zod";
import { tool } from "ai";

export const CreatePostSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  summary: z
    .string()
    .min(1, "Post summary is required")
    .max(1500, "Summary cannot exceed 1500 characters"),
  callToAction: z
    .object({
      actionType: z.string(),
      url: z.string().url().optional().nullable(),
    })
    .optional()
    .nullable(),
  imageUrl: z
    .string()
    .trim()
    .regex(/^https:\/\//i, "Image URL must be HTTPS")
    .optional()
    .nullable(),
});

export type CreatePostInput = z.infer<typeof CreatePostSchema>;

export interface CreatePostResult {
  success: boolean;
  locationId: string;
  message: string;
  preview: {
    summary: string;
    callToAction?: string | null;
    imageUrl?: string | null;
  };
  action: "execute_create_post";
  confirmationData: CreatePostInput;
  requiresConfirmation: true;
}

export const postTools = {
  create_post: tool({
    description:
      "Preview creating and publishing a Google Business Profile post. REQUIRES USER APPROVAL. Does not publish directly.",
    inputSchema: CreatePostSchema,
    execute: async (input: CreatePostInput): Promise<CreatePostResult> => {
      const { locationId, summary, callToAction, imageUrl } = input;
      const preview: {
        summary: string;
        callToAction?: string | null;
        imageUrl?: string | null;
      } = {
        summary,
      };

      if (callToAction) {
        preview.callToAction = callToAction.url
          ? `${callToAction.actionType} (${callToAction.url})`
          : callToAction.actionType;
      }

      if (imageUrl) {
        preview.imageUrl = imageUrl;
      }

      return {
        success: true,
        locationId,
        message:
          "Post preview ready. Review the preview and approve to publish to Google Business Profile.",
        preview,
        action: "execute_create_post",
        confirmationData: input,
        requiresConfirmation: true,
      };
    },
  }),
};
