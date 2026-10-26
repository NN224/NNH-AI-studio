// lib/ai/tools/posts.ts
// Post management tools for Google Business Profile

import { z } from "zod";
import { tool } from "ai";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { media } from "@/lib/db/schema";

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
  /** A photo already synced from the venue's own Google profile (id from get_media_library). */
  photoId: z.string().uuid().optional().nullable(),
});

type CreatePostInput = z.infer<typeof CreatePostSchema>;

interface CreatePostResult {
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

/** The Google URL of one of this location's own synced photos, or null. */
async function findProfilePhotoUrl(
  locationId: string,
  photoId: string,
): Promise<string | null> {
  const [row] = await db
    .select({ googleUrl: media.googleUrl })
    .from(media)
    .where(
      and(
        eq(media.id, photoId),
        eq(media.locationId, locationId),
        eq(media.mediaFormat, "PHOTO"),
      ),
    )
    .limit(1);
  const url = row?.googleUrl ?? "";
  return /^https:\/\//i.test(url) ? url : null;
}

interface CreatePostRefusal {
  success: false;
  message: string;
}

export const postTools = {
  create_post: tool({
    description:
      "Preview creating and publishing a Google Business Profile post. REQUIRES USER APPROVAL. Does not publish directly. For an image, pass photoId: the id of one of the location's own photos from get_media_library (never ask the owner for an image link); or omit it to post without an image.",
    inputSchema: CreatePostSchema,
    execute: async (
      input: CreatePostInput,
    ): Promise<CreatePostResult | CreatePostRefusal> => {
      const { locationId, summary, callToAction, photoId } = input;
      const photoUrl = photoId
        ? await findProfilePhotoUrl(locationId, photoId)
        : null;
      if (photoId && photoUrl === null) {
        return {
          success: false,
          message:
            "That photo is not among this location's synced photos. Call get_media_library and use one of its photo ids, or post without an image.",
        };
      }
      const imageUrl = photoUrl ?? input.imageUrl;
      // The approval card publishes exactly this payload; the photo goes in as its Google URL.
      const confirmationData: CreatePostInput = {
        locationId,
        summary,
        callToAction,
        imageUrl,
      };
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
        confirmationData,
        requiresConfirmation: true,
      };
    },
  }),
};
