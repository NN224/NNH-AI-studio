"use server";

import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { createSafeAction } from "@/lib/safe-action";
import { trackAIUsage } from "@/lib/ai/track-usage";
import {
  businessDna,
  googleAccounts,
  knowledgeBase,
  locations,
} from "@/lib/db/schema";
import { applyProfileChanges } from "@/lib/profile/apply-profile-changes";
import {
  profileChangesSchema,
  type ProfileChanges,
  type ProfileSaveResult,
} from "@/lib/profile/profile-changes-schema";
import { fetchAndSyncReviews, postReply } from "@/app/actions/reviews";
import { updateAutoReplyPreferences } from "@/app/actions/auto-reply";
import { saveBrandDnaAction } from "@/app/actions/brand-dna";
import {
  addKnowledgeEntry,
  updateKnowledgeEntry,
} from "@/app/actions/knowledge-base";
import { updateLocationAttributes } from "@/app/actions/attributes";
import { assertFeature, assertQuota } from "@/lib/billing-gate";
import { UserFacingError } from "@/lib/errors";
import { checkSyncCooldown, formatCooldownWait } from "@/lib/sync/cooldown";
import { getEntitlementsForProfile } from "@/app/data/subscription";
import { UpdateProfileFieldSchema } from "@/lib/ai/tools/types";
import { CreatePostSchema } from "@/lib/ai/tools/posts";
import { publishLocalPost } from "@/lib/posts/publish-post";
import { setPreference } from "@/lib/ai/memory";
import {
  AddKnowledgeEntryByLocationSchema,
  UpdateBrandDnaPatchSchema,
  UpdateKnowledgeEntryToolSchema,
  UpdateLocationAttributesToolSchema,
} from "@/lib/ai/tools/operations";

const ExecuteAutoReplyToggleSchema = z.object({
  locationId: z.string().uuid(),
  enabled: z.boolean(),
  scope: z.enum(["all", "positive_only", "negative_only"]).optional(),
});

const ExecuteReviewSyncSchema = z.object({
  locationId: z.string().uuid(),
});

const ExecuteRememberPreferenceSchema = z.object({
  locationId: z.string().uuid(),
  preferenceKey: z.string().min(1).max(200),
  preferenceValue: z.string().min(1).max(2000),
});

const ExecuteReplyToReviewSchema = z
  .object({
    reviewId: z.string().uuid(),
    replyText: z.string().min(1).max(4096).optional(),
    reply: z.string().min(1).max(4096).optional(),
  })
  .refine((data) => data.replyText !== undefined || data.reply !== undefined, {
    message: "replyText or reply is required",
  });

const ExecuteAgentToolActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("execute_create_post"),
    payload: CreatePostSchema,
  }),
  z.object({
    action: z.literal("execute_profile_field_update"),
    payload: UpdateProfileFieldSchema,
  }),
  z.object({
    action: z.literal("execute_auto_reply_toggle"),
    payload: ExecuteAutoReplyToggleSchema,
  }),
  z.object({
    action: z.literal("execute_review_sync"),
    payload: ExecuteReviewSyncSchema,
  }),
  z.object({
    action: z.literal("execute_remember_preference"),
    payload: ExecuteRememberPreferenceSchema,
  }),
  z.object({
    action: z.literal("execute_save_brand_dna"),
    payload: UpdateBrandDnaPatchSchema,
  }),
  z.object({
    action: z.literal("execute_add_knowledge_entry"),
    payload: AddKnowledgeEntryByLocationSchema,
  }),
  z.object({
    action: z.literal("execute_update_knowledge_entry"),
    payload: UpdateKnowledgeEntryToolSchema,
  }),
  z.object({
    action: z.literal("execute_update_location_attributes"),
    payload: UpdateLocationAttributesToolSchema,
  }),
  z.object({
    action: z.literal("execute_reply_to_review"),
    payload: ExecuteReplyToReviewSchema,
  }),
  z.object({
    action: z.literal("reply_to_review"),
    payload: ExecuteReplyToReviewSchema,
  }),
]);

export type ApprovedAgentToolActionName = z.infer<
  typeof ExecuteAgentToolActionSchema
>["action"];
export type ApprovedAgentToolActionInput = z.infer<
  typeof ExecuteAgentToolActionSchema
>;

async function getDnaIdByLocationId(
  db: typeof import("@/lib/db").db,
  locationId: string,
): Promise<string | null> {
  const [dna] = await db
    .select({ id: businessDna.id })
    .from(businessDna)
    .where(eq(businessDna.locationId, locationId))
    .limit(1);

  return dna?.id ?? null;
}

async function verifyKnowledgeEntryOwnership(
  db: typeof import("@/lib/db").db,
  userId: string,
  entryId: string,
): Promise<boolean> {
  const result = await db
    .select({ locationId: businessDna.locationId })
    .from(knowledgeBase)
    .innerJoin(businessDna, eq(knowledgeBase.dnaId, businessDna.id))
    .innerJoin(locations, eq(businessDna.locationId, locations.id))
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(eq(knowledgeBase.id, entryId), eq(googleAccounts.profileId, userId)),
    )
    .limit(1);

  return result.length > 0;
}

export const executeApprovedAgentToolAction = createSafeAction(
  ExecuteAgentToolActionSchema,
  async (input, ctx) => {
    const { db, helpers, user } = ctx;

    switch (input.action) {
      case "execute_create_post": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        await assertQuota(user.id, "postsPerMonth");

        const { locationId, summary, callToAction, imageUrl } = input.payload;
        const result = await publishLocalPost({
          db,
          locationId,
          summary,
          callToAction: callToAction
            ? {
                actionType: callToAction.actionType,
                url: callToAction.url ?? undefined,
              }
            : undefined,
          imageUrl: imageUrl ?? undefined,
        });
        await trackAIUsage({
          userId: user.id,
          locationId,
          actionType: "post_publish",
          modelName: "none",
          tokensInput: 0,
          tokensOutput: 0,
        });
        for (const tab of ["posts", "overview", "audit"]) {
          revalidatePath(`/dashboard/locations/${locationId}/${tab}`);
        }

        return {
          success: true,
          message: "Post published to Google successfully.",
          post: result.post,
        };
      }

      case "execute_profile_field_update": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        const parsedChanges = profileChangesSchema.safeParse({
          [input.payload.field]: input.payload.value,
        });
        if (!parsedChanges.success) {
          return {
            success: false,
            message:
              parsedChanges.error.issues[0]?.message ?? "Invalid value",
          };
        }
        const changes: ProfileChanges = parsedChanges.data;

        const result: ProfileSaveResult = await applyProfileChanges({
          db,
          userId: user.id,
          locationId: input.payload.locationId,
          changes,
        });

        switch (result.status) {
          case "saved":
            return {
              success: true,
              message: `Updated ${input.payload.field} successfully.`,
            };
          case "unchanged":
            return {
              success: true,
              message: "Nothing changed.",
            };
          case "reconnect":
            return {
              success: false,
              message:
                "Your Google connection expired. Reconnect it in Settings.",
            };
          case "rejected":
            return {
              success: false,
              message: `Google rejected the change: ${result.googleMessage}`,
            };
          case "invalid":
            return {
              success: false,
              message: result.reason,
            };
        }
        throw new Error("Unexpected profile save result");
      }

      case "execute_auto_reply_toggle": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        if (input.payload.enabled) {
          await assertFeature(user.id, "autoReply");
        }

        const scope = input.payload.scope ?? "positive_only";
        const autoReplyPositive = scope === "all" || scope === "positive_only";
        const autoReplyNegative = scope === "all" || scope === "negative_only";

        const result = await updateAutoReplyPreferences({
          locationId: input.payload.locationId,
          enabled: input.payload.enabled,
          autoReplyPositive,
          autoReplyNegative,
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to update auto-reply settings",
          };
        }

        return {
          success: true,
          message: input.payload.enabled
            ? "Auto-reply settings updated."
            : "Auto-reply disabled.",
        };
      }

      case "execute_review_sync": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        const [loc] = await db
          .select({ lastSyncAt: locations.lastSyncAt })
          .from(locations)
          .where(eq(locations.id, input.payload.locationId))
          .limit(1);

        const entitlements = await getEntitlementsForProfile(user.id);
        const cooldown = checkSyncCooldown(loc?.lastSyncAt, entitlements.plan);

        if (!cooldown.allowed) {
          throw new UserFacingError(
            formatCooldownWait(cooldown.remainingMinutes),
          );
        }

        const result = await fetchAndSyncReviews({
          locationId: input.payload.locationId,
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to sync reviews",
          };
        }

        return {
          success: true,
          message:
            result.data?.message ??
            "Review sync started. Updates may take a few minutes.",
        };
      }

      case "execute_remember_preference": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        await assertFeature(user.id, "aiLearning");

        await setPreference(
          input.payload.locationId,
          input.payload.preferenceKey,
          { value: input.payload.preferenceValue },
          "explicit",
        );

        return {
          success: true,
          message: "Preference saved successfully.",
        };
      }

      case "execute_save_brand_dna": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        const [currentDna] = await db
          .select({
            voiceTone: businessDna.voiceTone,
            languageStyle: businessDna.languageStyle,
            useEmojis: businessDna.useEmojis,
            signature: businessDna.signature,
            businessType: businessDna.businessType,
            keyServices: businessDna.keyServices,
            contactPhone: businessDna.contactPhone,
            contactEmail: businessDna.contactEmail,
            refundPolicy: businessDna.refundPolicy,
            bookingPolicy: businessDna.bookingPolicy,
            neverMention: businessDna.neverMention,
            allowDiscountOffers: businessDna.allowDiscountOffers,
            knowledgeBase: businessDna.knowledgeBase,
          })
          .from(businessDna)
          .where(eq(businessDna.locationId, input.payload.locationId))
          .limit(1);

        const businessType =
          input.payload.businessType ?? currentDna?.businessType ?? "";

        if (businessType.trim() === "") {
          return {
            success: false,
            message:
              "Business type is required before saving Brand DNA for this location.",
          };
        }

        const result = await saveBrandDnaAction({
          locationId: input.payload.locationId,
          voiceTone:
            input.payload.voiceTone ?? currentDna?.voiceTone ?? "friendly",
          languageStyle:
            input.payload.languageStyle ??
            currentDna?.languageStyle ??
            "modern",
          useEmojis: input.payload.useEmojis ?? currentDna?.useEmojis ?? true,
          signature:
            input.payload.signature ?? currentDna?.signature ?? undefined,
          businessType,
          keyServices:
            input.payload.keyServices ?? currentDna?.keyServices ?? [],
          contactPhone:
            input.payload.contactPhone ?? currentDna?.contactPhone ?? undefined,
          contactEmail:
            input.payload.contactEmail ?? currentDna?.contactEmail ?? undefined,
          refundPolicy:
            input.payload.refundPolicy ?? currentDna?.refundPolicy ?? undefined,
          bookingPolicy:
            input.payload.bookingPolicy ??
            currentDna?.bookingPolicy ??
            undefined,
          neverMention:
            input.payload.neverMention ?? currentDna?.neverMention ?? [],
          allowDiscountOffers:
            input.payload.allowDiscountOffers ??
            currentDna?.allowDiscountOffers ??
            false,
          knowledgeBase:
            input.payload.knowledgeBase ??
            currentDna?.knowledgeBase ??
            undefined,
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to save Brand DNA",
          };
        }

        return {
          success: true,
          message: "Brand DNA updated successfully.",
        };
      }

      case "execute_add_knowledge_entry": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        const dnaId = await getDnaIdByLocationId(db, input.payload.locationId);
        if (dnaId === null) {
          return {
            success: false,
            message: "Brand DNA must exist before adding knowledge entries.",
          };
        }

        const result = await addKnowledgeEntry({
          dnaId,
          question: input.payload.question,
          answer: input.payload.answer,
          category: input.payload.category,
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to add knowledge entry",
          };
        }

        return {
          success: true,
          message: "Knowledge entry created successfully.",
        };
      }

      case "execute_update_knowledge_entry": {
        const isOwner = await verifyKnowledgeEntryOwnership(
          db,
          user.id,
          input.payload.entryId,
        );
        if (!isOwner) {
          throw new Error("Knowledge entry not found or unauthorized");
        }

        const result = await updateKnowledgeEntry({
          entryId: input.payload.entryId,
          question: input.payload.question,
          answer: input.payload.answer,
          category: input.payload.category,
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to update knowledge entry",
          };
        }

        return {
          success: true,
          message: "Knowledge entry updated successfully.",
        };
      }

      case "execute_update_location_attributes": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        const result = await updateLocationAttributes({
          locationId: input.payload.locationId,
          attributes: input.payload.attributes,
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to update location attributes",
          };
        }

        return {
          success: true,
          message: "Location attributes updated successfully.",
        };
      }

      case "execute_reply_to_review":
      case "reply_to_review": {
        if (
          (await helpers.verifyReviewOwnership(input.payload.reviewId)) !== true
        ) {
          throw new Error("Review not found or unauthorized");
        }

        const replyText = input.payload.replyText ?? input.payload.reply ?? "";

        const result = await postReply({
          reviewId: input.payload.reviewId,
          replyText,
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to post reply",
          };
        }

        return {
          success: true,
          message: "Reply posted successfully.",
        };
      }
    }
  },
);
