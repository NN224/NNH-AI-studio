import { z } from "zod";
import { tool } from "ai";
import { and, desc, eq, ilike } from "drizzle-orm";
import { db } from "@/lib/db";
import { businessDna, knowledgeBase, locations, media } from "@/lib/db/schema";
import { getGroupedAttributes } from "@/app/actions/attributes";
import { logError } from "@/lib/logger";

const voiceToneEnum = z.enum([
  "formal",
  "casual",
  "friendly",
  "witty",
  "empathetic",
]);

const languageStyleEnum = z.enum(["modern", "traditional", "direct"]);
const reportFrequencyEnum = z.enum(["weekly", "biweekly", "monthly"]);

export const UpdateBrandDnaPatchSchema = z
  .object({
    locationId: z.string().uuid(),
    voiceTone: voiceToneEnum.optional(),
    languageStyle: languageStyleEnum.optional(),
    useEmojis: z.boolean().optional(),
    signature: z.string().optional(),
    businessType: z.string().min(1).optional(),
    keyServices: z.array(z.string()).optional(),
    contactPhone: z.string().optional(),
    contactEmail: z.string().email().optional().or(z.literal("")),
    refundPolicy: z.string().optional(),
    bookingPolicy: z.string().optional(),
    neverMention: z.array(z.string()).optional(),
    allowDiscountOffers: z.boolean().optional(),
    knowledgeBase: z.string().optional(),
  })
  .refine(
    (input) =>
      input.voiceTone !== undefined ||
      input.languageStyle !== undefined ||
      input.useEmojis !== undefined ||
      input.signature !== undefined ||
      input.businessType !== undefined ||
      input.keyServices !== undefined ||
      input.contactPhone !== undefined ||
      input.contactEmail !== undefined ||
      input.refundPolicy !== undefined ||
      input.bookingPolicy !== undefined ||
      input.neverMention !== undefined ||
      input.allowDiscountOffers !== undefined ||
      input.knowledgeBase !== undefined,
    { message: "At least one Brand DNA field must be provided" },
  );

export const AddKnowledgeEntryByLocationSchema = z.object({
  locationId: z.string().uuid(),
  question: z.string().min(1).max(500),
  answer: z.string().min(1).max(2000),
  category: z.string().max(100).optional(),
});

export const UpdateKnowledgeEntryToolSchema = z.object({
  entryId: z.string().uuid(),
  question: z.string().min(1).max(500),
  answer: z.string().min(1).max(2000),
  category: z.string().max(100).optional(),
});

export const DeleteKnowledgeEntryToolSchema = z.object({
  entryId: z.string().uuid(),
});

export const UpdateReportSettingsToolSchema = z
  .object({
    locationId: z.string().uuid(),
    isActive: z.boolean(),
    recipients: z.array(z.string().email()),
    frequency: reportFrequencyEnum,
  })
  .refine((input) => input.isActive === false || input.recipients.length > 0, {
    message:
      "At least one recipient is required when report delivery is active",
    path: ["recipients"],
  });

const attributeValueSchema = z.object({
  name: z.string().min(1),
  valueType: z.enum(["BOOL", "ENUM", "REPEATED_ENUM", "URL"]),
  values: z.array(z.union([z.string(), z.boolean()])).optional(),
  repeatedEnumValue: z
    .object({
      setValues: z.array(z.string()).optional(),
      unsetValues: z.array(z.string()).optional(),
    })
    .optional(),
  uriValues: z
    .array(
      z.object({
        uri: z.string().url(),
      }),
    )
    .optional(),
});

export const UpdateLocationAttributesToolSchema = z.object({
  locationId: z.string().uuid(),
  attributes: z.array(attributeValueSchema).min(1),
});

export const SyncLocationToGoogleToolSchema = z.object({
  locationId: z.string().uuid(),
});

const getKnowledgeBaseEntriesSchema = z.object({
  locationId: z.string().uuid(),
  category: z.string().optional(),
  limit: z.number().int().min(1).max(50).default(20).optional(),
});

const getMediaLibrarySchema = z.object({
  locationId: z.string().uuid(),
  category: z.string().optional(),
  limit: z.number().int().min(1).max(50).default(20).optional(),
});

const getGroupedAttributesToolSchema = z.object({
  locationId: z.string().uuid(),
  categoryId: z.string().optional(),
  regionCode: z.string().default("AE").optional(),
  languageCode: z.string().default("en").optional(),
});

async function getDnaIdForLocation(locationId: string): Promise<string | null> {
  const [dna] = await db
    .select({ id: businessDna.id })
    .from(businessDna)
    .where(eq(businessDna.locationId, locationId))
    .limit(1);

  return dna?.id ?? null;
}

async function getPrimaryCategoryId(
  locationId: string,
): Promise<string | null> {
  const [location] = await db
    .select({ primaryCategoryId: locations.primaryCategoryId })
    .from(locations)
    .where(eq(locations.id, locationId))
    .limit(1);

  return location?.primaryCategoryId ?? null;
}

export const operationsTools = {
  update_brand_dna: tool({
    description:
      "Preview Brand DNA changes for a location. This does not save until approved.",
    inputSchema: UpdateBrandDnaPatchSchema,
    execute: async (input) => ({
      success: true,
      message:
        "Brand DNA update preview ready. Approve to apply these changes.",
      preview: {
        voiceTone: input.voiceTone,
        languageStyle: input.languageStyle,
        useEmojis: input.useEmojis,
        signature: input.signature,
        businessType: input.businessType,
        keyServices: input.keyServices,
        contactPhone: input.contactPhone,
        contactEmail: input.contactEmail,
        refundPolicy: input.refundPolicy,
        bookingPolicy: input.bookingPolicy,
        neverMention: input.neverMention,
        allowDiscountOffers: input.allowDiscountOffers,
        knowledgeBase: input.knowledgeBase,
      },
      action: "execute_save_brand_dna",
      confirmationData: input,
      requiresConfirmation: true,
    }),
  }),

  get_knowledge_base_entries: tool({
    description:
      "Get knowledge base entries for a location, optionally filtered by category.",
    inputSchema: getKnowledgeBaseEntriesSchema,
    execute: async (input) => {
      try {
        const dnaId = await getDnaIdForLocation(input.locationId);
        if (dnaId === null) {
          return {
            success: true,
            locationId: input.locationId,
            entries: [],
            count: 0,
            message: "No knowledge base configured for this location.",
          };
        }

        const entries = await db
          .select({
            id: knowledgeBase.id,
            question: knowledgeBase.question,
            answer: knowledgeBase.answer,
            category: knowledgeBase.category,
            usageCount: knowledgeBase.usageCount,
            confidenceScore: knowledgeBase.confidenceScore,
            updatedAt: knowledgeBase.updatedAt,
          })
          .from(knowledgeBase)
          .where(
            input.category !== undefined && input.category.trim() !== ""
              ? and(
                  eq(knowledgeBase.dnaId, dnaId),
                  ilike(knowledgeBase.category, `%${input.category.trim()}%`),
                )
              : eq(knowledgeBase.dnaId, dnaId),
          )
          .orderBy(desc(knowledgeBase.updatedAt))
          .limit(input.limit ?? 20);

        return {
          success: true,
          locationId: input.locationId,
          entries,
          count: entries.length,
        };
      } catch (error) {
        logError("[get_knowledge_base_entries] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  add_knowledge_entry: tool({
    description: "Preview creating a new knowledge base entry for a location.",
    inputSchema: AddKnowledgeEntryByLocationSchema,
    execute: async (input) => ({
      success: true,
      message:
        "Knowledge base entry preview ready. Approve to create this entry.",
      preview: {
        question: input.question,
        answer: input.answer,
        category: input.category ?? "general",
      },
      action: "execute_add_knowledge_entry",
      confirmationData: input,
      requiresConfirmation: true,
    }),
  }),

  update_knowledge_entry: tool({
    description:
      "Preview updating an existing knowledge base entry before saving.",
    inputSchema: UpdateKnowledgeEntryToolSchema,
    execute: async (input) => ({
      success: true,
      message: "Knowledge base entry update preview ready. Approve to save it.",
      preview: {
        question: input.question,
        answer: input.answer,
        category: input.category ?? "general",
      },
      action: "execute_update_knowledge_entry",
      confirmationData: input,
      requiresConfirmation: true,
    }),
  }),

  get_media_library: tool({
    description:
      "Get media items for a location, including uploaded images and videos.",
    inputSchema: getMediaLibrarySchema,
    execute: async (input) => {
      try {
        const [location] = await db
          .select({
            logoUrl: locations.supabaseLogoUrl,
            coverUrl: locations.supabaseCoverUrl,
          })
          .from(locations)
          .where(eq(locations.id, input.locationId))
          .limit(1);

        const conditions = [eq(media.locationId, input.locationId)];
        if (input.category !== undefined && input.category.trim() !== "") {
          conditions.push(eq(media.category, input.category.trim()));
        }

        const mediaItems = await db
          .select({
            id: media.id,
            googleUrl: media.googleUrl,
            supabaseUrl: media.supabaseUrl,
            category: media.category,
            mediaFormat: media.mediaFormat,
            description: media.description,
            createdAt: media.createdAt,
          })
          .from(media)
          .where(and(...conditions))
          .orderBy(desc(media.createdAt))
          .limit(input.limit ?? 20);

        return {
          success: true,
          locationId: input.locationId,
          featured: {
            logoUrl: location?.logoUrl ?? null,
            coverUrl: location?.coverUrl ?? null,
          },
          mediaItems,
          count: mediaItems.length,
        };
      } catch (error) {
        logError("[get_media_library] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  get_grouped_attributes: tool({
    description:
      "Get editable Google Business attributes grouped by category for a location.",
    inputSchema: getGroupedAttributesToolSchema,
    execute: async (input) => {
      try {
        const categoryId =
          input.categoryId ?? (await getPrimaryCategoryId(input.locationId));

        if (categoryId === null || categoryId.trim() === "") {
          return {
            success: false,
            message: "This location does not have a primary category yet.",
          };
        }

        const result = await getGroupedAttributes({
          locationId: input.locationId,
          categoryId,
          regionCode: input.regionCode ?? "AE",
          languageCode: input.languageCode ?? "en",
        });

        if (!result.success) {
          return {
            success: false,
            message:
              result.error ??
              "Failed to load grouped attributes for this location.",
          };
        }

        return {
          success: true,
          locationId: input.locationId,
          categoryId,
          groups: result.data?.groups ?? [],
        };
      } catch (error) {
        logError("[get_grouped_attributes] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  update_location_attributes: tool({
    description:
      "Preview changes to Google Business attributes before applying them.",
    inputSchema: UpdateLocationAttributesToolSchema,
    execute: async (input) => ({
      success: true,
      message: "Attribute update preview ready. Approve to apply it.",
      preview: {
        attributesCount: input.attributes.length,
        attributes: input.attributes.map((attribute) => ({
          name: attribute.name,
          valueType: attribute.valueType,
          values: attribute.values,
          repeatedEnumValue: attribute.repeatedEnumValue,
          uriValues: attribute.uriValues,
        })),
      },
      action: "execute_update_location_attributes",
      confirmationData: input,
      requiresConfirmation: true,
    }),
  }),

  sync_location_to_google: tool({
    description:
      "Preview syncing the current profile data for a location to Google Business Profile.",
    inputSchema: SyncLocationToGoogleToolSchema,
    execute: async (input) => ({
      success: true,
      message:
        "Sync preview ready. Approve to push the latest profile changes to Google.",
      preview: {
        locationId: input.locationId,
      },
      action: "execute_sync_location_to_google",
      confirmationData: input,
      requiresConfirmation: true,
    }),
  }),
};
