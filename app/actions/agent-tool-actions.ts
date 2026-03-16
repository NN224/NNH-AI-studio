"use server";

import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { createSafeAction } from "@/lib/safe-action";
import {
  businessDna,
  geoGridConfigs,
  googleAccounts,
  internalTickets,
  keywords,
  locations,
  notifications,
  reviewPatterns,
  reviews,
} from "@/lib/db/schema";
import { updateLocation } from "@/app/actions/locations";
import { syncLocationToGoogle } from "@/app/actions/locations";
import { addCompetitor, removeCompetitor } from "@/app/actions/competitors";
import { deletePostAction } from "@/app/actions/posts";
import { fetchAndSyncReviews } from "@/app/actions/reviews";
import { updateAutoReplyPreferences } from "@/app/actions/auto-reply";
import { saveBrandDnaAction } from "@/app/actions/brand-dna";
import {
  addKnowledgeEntry,
  deleteKnowledgeEntry,
  updateKnowledgeEntry,
} from "@/app/actions/knowledge-base";
import { addKeyword, deleteKeyword } from "@/app/actions/keywords";
import { updateLocationAttributes } from "@/app/actions/attributes";
import { saveReportSettings } from "@/app/actions/reports";
import {
  runGeoGridCheckAction,
  setupGeoGridAction,
} from "@/app/actions/geo-grid";
import {
  getNotificationSettings,
  updateNotificationSettings,
} from "@/lib/services/notification-service";
import {
  buildNotificationChannels,
  mapNotificationSettingsToToolPreferences,
} from "@/lib/ai/tools/notification-preferences";
import {
  UpdateLocationInfoSchema,
  UpdateProfileFieldSchema,
  formatCategoryDisplayName,
} from "@/lib/ai/tools/types";
import { setPreference } from "@/lib/ai/memory";
import { markPatternAddressed } from "@/lib/ai/review-analysis/pattern-detector";
import {
  AddCompetitorToolSchema,
  AddKnowledgeEntryByLocationSchema,
  AddTrackedKeywordSchema,
  RemoveCompetitorToolSchema,
  DeleteKnowledgeEntryToolSchema,
  DeleteTrackedKeywordSchema,
  RunGeoGridCheckToolSchema,
  SetupGeoGridToolSchema,
  SyncLocationToGoogleToolSchema,
  UpdateBrandDnaPatchSchema,
  UpdateKnowledgeEntryToolSchema,
  UpdateLocationAttributesToolSchema,
  UpdateReportSettingsToolSchema,
} from "@/lib/ai/tools/operations";
import { DeletePostToolSchema } from "@/lib/ai/tools/posts";

const ExecuteNotificationPreferencesSchema = z.object({
  locationId: z.string().uuid(),
  emailEnabled: z.boolean().optional(),
  pushEnabled: z.boolean().optional(),
  dailyDigest: z.boolean().optional(),
  digestTime: z
    .string()
    .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .optional(),
  negativeReviewAlerts: z.boolean().optional(),
  weeklyReport: z.boolean().optional(),
});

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

const ExecuteCreateInternalTicketSchema = z.object({
  reviewId: z.string().uuid(),
  title: z.string().max(200),
  description: z.string().max(2000),
  priority: z
    .enum(["low", "medium", "high", "urgent"])
    .default("medium")
    .optional(),
});

const ExecuteMarkPatternAddressedSchema = z.object({
  patternId: z.string().uuid(),
  resolution: z.string().max(500).optional(),
});

const ExecuteAgentToolActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("execute_location_update"),
    payload: UpdateLocationInfoSchema,
  }),
  z.object({
    action: z.literal("execute_profile_field_update"),
    payload: UpdateProfileFieldSchema,
  }),
  z.object({
    action: z.literal("execute_notification_preferences_update"),
    payload: ExecuteNotificationPreferencesSchema,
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
    action: z.literal("execute_mark_notification_read"),
    payload: z.object({ notificationId: z.string().uuid() }),
  }),
  z.object({
    action: z.literal("execute_mark_all_notifications_read"),
    payload: z.object({ locationId: z.string().uuid() }),
  }),
  z.object({
    action: z.literal("execute_remember_preference"),
    payload: ExecuteRememberPreferenceSchema,
  }),
  z.object({
    action: z.literal("execute_create_internal_ticket"),
    payload: ExecuteCreateInternalTicketSchema,
  }),
  z.object({
    action: z.literal("execute_mark_pattern_addressed"),
    payload: ExecuteMarkPatternAddressedSchema,
  }),
  z.object({
    action: z.literal("execute_delete_post"),
    payload: DeletePostToolSchema,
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
    action: z.literal("execute_delete_knowledge_entry"),
    payload: DeleteKnowledgeEntryToolSchema,
  }),
  z.object({
    action: z.literal("execute_add_tracked_keyword"),
    payload: AddTrackedKeywordSchema,
  }),
  z.object({
    action: z.literal("execute_add_competitor"),
    payload: AddCompetitorToolSchema,
  }),
  z.object({
    action: z.literal("execute_remove_competitor"),
    payload: RemoveCompetitorToolSchema,
  }),
  z.object({
    action: z.literal("execute_save_report_settings"),
    payload: UpdateReportSettingsToolSchema,
  }),
  z.object({
    action: z.literal("execute_delete_tracked_keyword"),
    payload: DeleteTrackedKeywordSchema,
  }),
  z.object({
    action: z.literal("execute_setup_geo_grid"),
    payload: SetupGeoGridToolSchema,
  }),
  z.object({
    action: z.literal("execute_run_geo_grid_check"),
    payload: RunGeoGridCheckToolSchema,
  }),
  z.object({
    action: z.literal("execute_update_location_attributes"),
    payload: UpdateLocationAttributesToolSchema,
  }),
  z.object({
    action: z.literal("execute_sync_location_to_google"),
    payload: SyncLocationToGoogleToolSchema,
  }),
]);

export type ApprovedAgentToolActionName = z.infer<
  typeof ExecuteAgentToolActionSchema
>["action"];
export type ApprovedAgentToolActionInput = z.infer<
  typeof ExecuteAgentToolActionSchema
>;

async function getLocationOwnerUserId(
  db: typeof import("@/lib/db").db,
  locationId: string,
): Promise<string> {
  const [locationOwner] = await db
    .select({ userId: googleAccounts.profileId })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(eq(locations.id, locationId))
    .limit(1);

  if (locationOwner === undefined) {
    throw new Error("Location not found");
  }

  return locationOwner.userId;
}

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

async function getLocationCoordinatesByLocationId(
  db: typeof import("@/lib/db").db,
  locationId: string,
): Promise<{ latitude: number; longitude: number } | null> {
  const [location] = await db
    .select({
      latitude: locations.latitude,
      longitude: locations.longitude,
    })
    .from(locations)
    .where(eq(locations.id, locationId))
    .limit(1);

  const latitude = Number(location?.latitude);
  const longitude = Number(location?.longitude);

  if (
    Number.isFinite(latitude) === false ||
    Number.isFinite(longitude) === false
  ) {
    return null;
  }

  return { latitude, longitude };
}

async function getKeywordIdByLocationAndTerm(
  db: typeof import("@/lib/db").db,
  locationId: string,
  keyword: string,
): Promise<string | null> {
  const normalizedKeyword = keyword.toLowerCase().trim();

  const [keywordRecord] = await db
    .select({ id: keywords.id })
    .from(keywords)
    .where(
      and(
        eq(keywords.locationId, locationId),
        eq(keywords.term, normalizedKeyword),
      ),
    )
    .limit(1);

  return keywordRecord?.id ?? null;
}

export const executeApprovedAgentToolAction = createSafeAction(
  ExecuteAgentToolActionSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;

    switch (input.action) {
      case "execute_location_update": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        const {
          locationId,
          description,
          phone,
          websiteUrl,
          primaryCategory,
          additionalCategories,
          regularHours,
        } = input.payload;

        const updateData: Record<string, unknown> = {};
        const updatedFields: string[] = [];

        if (description !== undefined) {
          updateData.description = description;
          updatedFields.push("description");
        }
        if (phone !== undefined) {
          updateData.phone = phone;
          updatedFields.push("phone");
        }
        if (websiteUrl !== undefined) {
          updateData.websiteUrl = websiteUrl;
          updatedFields.push("websiteUrl");
        }
        if (regularHours !== undefined) {
          updateData.regularHours = regularHours;
          updatedFields.push("regularHours");
        }
        if (primaryCategory !== undefined) {
          updateData.primaryCategory = {
            displayName: formatCategoryDisplayName(primaryCategory),
            categoryId: primaryCategory,
          };
          updatedFields.push("primaryCategory");
        }
        if (additionalCategories !== undefined) {
          updateData.additionalCategories = additionalCategories.map(
            (categoryId) => ({
              displayName: formatCategoryDisplayName(categoryId),
              categoryId,
            }),
          );
          updatedFields.push("additionalCategories");
        }

        const result = await updateLocation({
          locationId,
          data: updateData,
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to update location",
          };
        }

        return {
          success: true,
          message: `Updated ${updatedFields.join(", ")} successfully.`,
        };
      }

      case "execute_profile_field_update": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        const result = await updateLocation({
          locationId: input.payload.locationId,
          data: { [input.payload.field]: input.payload.value },
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to update profile field",
          };
        }

        return {
          success: true,
          message: `Updated ${input.payload.field} successfully.`,
        };
      }

      case "execute_notification_preferences_update": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        const userId = await getLocationOwnerUserId(
          db,
          input.payload.locationId,
        );
        const currentSettingsResult = await getNotificationSettings(userId);

        if (
          !currentSettingsResult.success ||
          currentSettingsResult.data === undefined
        ) {
          return {
            success: false,
            message:
              currentSettingsResult.error ??
              "Failed to load current notification preferences",
          };
        }

        const currentPreferences = mapNotificationSettingsToToolPreferences(
          currentSettingsResult.data,
        );
        const emailEnabled =
          input.payload.emailEnabled ?? currentPreferences.emailEnabled;
        const pushEnabled =
          input.payload.pushEnabled ?? currentPreferences.pushEnabled;
        const negativeReviewAlerts =
          input.payload.negativeReviewAlerts ??
          currentPreferences.negativeReviewAlerts;

        const updateResult = await updateNotificationSettings({
          userId,
          urgentReviews: negativeReviewAlerts
            ? buildNotificationChannels({
                emailEnabled,
                pushEnabled,
                includeInApp: true,
              })
            : [],
          newReviews: buildNotificationChannels({
            emailEnabled,
            pushEnabled,
            includeInApp: true,
          }),
          dailyDigest:
            input.payload.dailyDigest ?? currentPreferences.dailyDigest,
          digestTime: input.payload.digestTime ?? currentPreferences.digestTime,
          weeklyReport:
            input.payload.weeklyReport ?? currentPreferences.weeklyReport,
        });

        if (!updateResult.success) {
          return {
            success: false,
            message:
              updateResult.error ?? "Failed to update notification preferences",
          };
        }

        return {
          success: true,
          message: "Notification preferences updated successfully.",
        };
      }

      case "execute_auto_reply_toggle": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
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

      case "execute_mark_notification_read": {
        const [notification] = await db
          .select({
            id: notifications.id,
            locationId: notifications.locationId,
          })
          .from(notifications)
          .where(eq(notifications.id, input.payload.notificationId))
          .limit(1);

        if (notification === undefined) {
          return {
            success: false,
            message: "Notification not found",
          };
        }

        if (
          notification.locationId !== null &&
          (await helpers.verifyLocationOwnership(notification.locationId)) !==
            true
        ) {
          throw new Error("Notification not found or unauthorized");
        }

        await db
          .update(notifications)
          .set({ isRead: true, readAt: new Date() })
          .where(eq(notifications.id, input.payload.notificationId));

        return {
          success: true,
          message: "Notification marked as read.",
        };
      }

      case "execute_mark_all_notifications_read": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        await db
          .update(notifications)
          .set({ isRead: true, readAt: new Date() })
          .where(
            and(
              eq(notifications.locationId, input.payload.locationId),
              eq(notifications.isRead, false),
            ),
          );

        return {
          success: true,
          message: "All notifications marked as read.",
        };
      }

      case "execute_remember_preference": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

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

      case "execute_create_internal_ticket": {
        if (
          (await helpers.verifyReviewOwnership(input.payload.reviewId)) !== true
        ) {
          throw new Error("Review not found or unauthorized");
        }

        const [review] = await db
          .select({ locationId: reviews.locationId })
          .from(reviews)
          .where(eq(reviews.id, input.payload.reviewId))
          .limit(1);

        if (review === undefined) {
          return {
            success: false,
            message: "Review not found",
          };
        }

        await db
          .insert(internalTickets)
          .values({
            locationId: review.locationId,
            reviewId: input.payload.reviewId,
            title: input.payload.title,
            description: input.payload.description,
            priority: input.payload.priority ?? "medium",
            category: "other",
            status: "open",
          })
          .returning({ id: internalTickets.id });

        return {
          success: true,
          message: "Internal ticket created successfully.",
        };
      }

      case "execute_mark_pattern_addressed": {
        const [pattern] = await db
          .select({ locationId: reviewPatterns.locationId })
          .from(reviewPatterns)
          .where(eq(reviewPatterns.id, input.payload.patternId))
          .limit(1);

        if (pattern === undefined) {
          return {
            success: false,
            message: "Pattern not found",
          };
        }

        if (
          (await helpers.verifyLocationOwnership(pattern.locationId)) !== true
        ) {
          throw new Error("Pattern not found or unauthorized");
        }

        await markPatternAddressed(
          input.payload.patternId,
          input.payload.resolution,
        );

        return {
          success: true,
          message: "Pattern marked as addressed.",
        };
      }

      case "execute_delete_post": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        const result = await deletePostAction({
          locationId: input.payload.locationId,
          postId: input.payload.postId,
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to delete post",
          };
        }

        return {
          success: true,
          message: "Post deleted successfully.",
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

      case "execute_delete_knowledge_entry": {
        const result = await deleteKnowledgeEntry({
          entryId: input.payload.entryId,
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to delete knowledge entry",
          };
        }

        return {
          success: true,
          message: "Knowledge entry deleted successfully.",
        };
      }

      case "execute_add_tracked_keyword": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        const result = await addKeyword({
          locationId: input.payload.locationId,
          keyword: input.payload.keyword,
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to add tracked keyword",
          };
        }

        return {
          success: true,
          message: "Keyword tracking enabled successfully.",
        };
      }

      case "execute_add_competitor": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        const result = await addCompetitor({
          locationId: input.payload.locationId,
          placeId: input.payload.placeId,
          name: input.payload.name,
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to add competitor",
          };
        }

        return {
          success: true,
          message: "Competitor tracking enabled successfully.",
        };
      }

      case "execute_remove_competitor": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        const result = await removeCompetitor({
          locationId: input.payload.locationId,
          trackingId: input.payload.trackingId,
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to remove competitor",
          };
        }

        return {
          success: true,
          message: "Competitor removed successfully.",
        };
      }

      case "execute_save_report_settings": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        const result = await saveReportSettings({
          locationId: input.payload.locationId,
          isActive: input.payload.isActive,
          recipients: input.payload.recipients,
          frequency: input.payload.frequency,
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to save report settings",
          };
        }

        return {
          success: true,
          message: "Report settings updated successfully.",
        };
      }

      case "execute_delete_tracked_keyword": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        const normalizedKeyword = input.payload.keyword.toLowerCase().trim();
        const [keywordRecord] = await db
          .select({ id: keywords.id })
          .from(keywords)
          .where(
            and(
              eq(keywords.locationId, input.payload.locationId),
              eq(keywords.term, normalizedKeyword),
            ),
          )
          .limit(1);

        if (keywordRecord === undefined) {
          return {
            success: false,
            message: "Tracked keyword not found for this location.",
          };
        }

        const result = await deleteKeyword({
          keywordId: keywordRecord.id,
          locationId: input.payload.locationId,
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to delete tracked keyword",
          };
        }

        return {
          success: true,
          message: "Keyword removed from tracking successfully.",
        };
      }

      case "execute_setup_geo_grid": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        const keywordId = await getKeywordIdByLocationAndTerm(
          db,
          input.payload.locationId,
          input.payload.keyword,
        );

        if (keywordId === null) {
          return {
            success: false,
            message: "Tracked keyword not found for this location.",
          };
        }

        const coordinates = await getLocationCoordinatesByLocationId(
          db,
          input.payload.locationId,
        );

        if (
          input.payload.centerLat === undefined &&
          input.payload.centerLng === undefined &&
          coordinates === null
        ) {
          return {
            success: false,
            message:
              "This location does not have valid coordinates for geo-grid setup.",
          };
        }

        const result = await setupGeoGridAction({
          keywordId,
          gridSize: input.payload.gridSize,
          radiusKm: input.payload.radiusKm,
          centerLat: input.payload.centerLat ?? coordinates?.latitude ?? 0,
          centerLng: input.payload.centerLng ?? coordinates?.longitude ?? 0,
          checkFrequency: input.payload.checkFrequency ?? "weekly",
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to set up geo-grid tracking",
          };
        }

        return {
          success: true,
          message: "Geo-grid settings saved successfully.",
        };
      }

      case "execute_run_geo_grid_check": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        const keywordId = await getKeywordIdByLocationAndTerm(
          db,
          input.payload.locationId,
          input.payload.keyword,
        );

        if (keywordId === null) {
          return {
            success: false,
            message: "Tracked keyword not found for this location.",
          };
        }

        const [config] = await db
          .select({ id: geoGridConfigs.id })
          .from(geoGridConfigs)
          .where(eq(geoGridConfigs.keywordId, keywordId))
          .limit(1);

        if (config === undefined) {
          return {
            success: false,
            message: "Geo-grid is not configured for this keyword yet.",
          };
        }

        const result = await runGeoGridCheckAction({
          configId: config.id,
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to run geo-grid check",
          };
        }

        return {
          success: true,
          message: "Geo-grid check started successfully.",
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

      case "execute_sync_location_to_google": {
        if (
          (await helpers.verifyLocationOwnership(input.payload.locationId)) !==
          true
        ) {
          throw new Error("Location not found or unauthorized");
        }

        const result = await syncLocationToGoogle({
          locationId: input.payload.locationId,
        });

        if (!result.success) {
          return {
            success: false,
            message: result.error ?? "Failed to sync location to Google",
          };
        }

        return {
          success: true,
          message:
            result.data?.message ??
            "Location sync to Google started successfully.",
        };
      }
    }
  },
);
