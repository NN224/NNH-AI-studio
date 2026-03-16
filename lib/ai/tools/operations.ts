import { z } from "zod";
import { tool } from "ai";
import { and, desc, eq, ilike } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  businessDna,
  competitorTracking,
  geoGridConfigs,
  geoGridResults,
  knowledgeBase,
  keywords,
  locations,
  media,
  scheduledReports,
} from "@/lib/db/schema";
import { getGroupedAttributes } from "@/app/actions/attributes";
import { logError } from "@/lib/logger";
import {
  getCompetitorComparison,
  searchCompetitors,
} from "@/lib/services/competitor-service";

const voiceToneEnum = z.enum([
  "formal",
  "casual",
  "friendly",
  "witty",
  "empathetic",
]);

const languageStyleEnum = z.enum(["modern", "traditional", "direct"]);
const reportFrequencyEnum = z.enum(["weekly", "biweekly", "monthly"]);
const geoGridFrequencyEnum = z.enum(["daily", "twice_weekly", "weekly"]);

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

export const AddTrackedKeywordSchema = z.object({
  locationId: z.string().uuid(),
  keyword: z.string().min(2).max(100),
});

export const DeleteTrackedKeywordSchema = z.object({
  locationId: z.string().uuid(),
  keyword: z.string().min(2).max(100),
});

export const AddCompetitorToolSchema = z.object({
  locationId: z.string().uuid(),
  placeId: z.string().min(1),
  name: z.string().min(1).max(200),
});

export const RemoveCompetitorToolSchema = z.object({
  locationId: z.string().uuid(),
  trackingId: z.string().uuid(),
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

export const SetupGeoGridToolSchema = z
  .object({
    locationId: z.string().uuid(),
    keyword: z.string().min(2).max(100),
    gridSize: z.union([z.literal(3), z.literal(5), z.literal(7)]).default(5),
    radiusKm: z.number().min(1).max(50).default(5),
    centerLat: z.number().min(-90).max(90).optional(),
    centerLng: z.number().min(-180).max(180).optional(),
    checkFrequency: geoGridFrequencyEnum.default("weekly").optional(),
  })
  .refine(
    (input) =>
      (input.centerLat === undefined && input.centerLng === undefined) ||
      (input.centerLat !== undefined && input.centerLng !== undefined),
    {
      message: "centerLat and centerLng must both be provided together",
      path: ["centerLat"],
    },
  );

export const RunGeoGridCheckToolSchema = z.object({
  locationId: z.string().uuid(),
  keyword: z.string().min(2).max(100),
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

const getTrackedKeywordsSchema = z.object({
  locationId: z.string().uuid(),
});

const getCompetitorsSchema = z.object({
  locationId: z.string().uuid(),
});

const searchCompetitorsToolSchema = z.object({
  locationId: z.string().uuid(),
  query: z.string().min(2).max(200),
});

const getReportSettingsSchema = z.object({
  locationId: z.string().uuid(),
});

const getMediaLibrarySchema = z.object({
  locationId: z.string().uuid(),
  category: z.string().optional(),
  limit: z.number().int().min(1).max(50).default(20).optional(),
});

const getGeoGridStatusSchema = z.object({
  locationId: z.string().uuid(),
  keyword: z.string().min(2).max(100),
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

async function getLocationCoordinates(locationId: string): Promise<{
  latitude: number;
  longitude: number;
  googleLocationId: string | null;
} | null> {
  const [location] = await db
    .select({
      latitude: locations.latitude,
      longitude: locations.longitude,
      googleLocationId: locations.googleLocationId,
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

  return {
    latitude,
    longitude,
    googleLocationId: location?.googleLocationId ?? null,
  };
}

async function findKeywordForLocation(
  locationId: string,
  keyword: string,
): Promise<{ id: string; term: string } | null> {
  const normalizedKeyword = keyword.toLowerCase().trim();

  const [keywordRecord] = await db
    .select({
      id: keywords.id,
      term: keywords.term,
    })
    .from(keywords)
    .where(
      and(
        eq(keywords.locationId, locationId),
        eq(keywords.term, normalizedKeyword),
      ),
    )
    .limit(1);

  return keywordRecord ?? null;
}

export const operationsTools = {
  get_brand_dna: tool({
    description:
      "Get the current Brand DNA settings for a location, including tone and business rules.",
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (input) => {
      try {
        const [dna] = await db
          .select({
            id: businessDna.id,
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
          .where(eq(businessDna.locationId, input.locationId))
          .limit(1);

        if (dna === undefined) {
          return {
            success: true,
            locationId: input.locationId,
            found: false,
            message: "No Brand DNA configured yet.",
          };
        }

        return {
          success: true,
          locationId: input.locationId,
          found: true,
          brandDna: dna,
        };
      } catch (error) {
        logError("[get_brand_dna] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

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

  delete_knowledge_entry: tool({
    description: "Preview deleting a knowledge base entry before removing it.",
    inputSchema: DeleteKnowledgeEntryToolSchema,
    execute: async (input) => {
      try {
        const [entry] = await db
          .select({
            question: knowledgeBase.question,
            category: knowledgeBase.category,
          })
          .from(knowledgeBase)
          .where(eq(knowledgeBase.id, input.entryId))
          .limit(1);

        return {
          success: true,
          message:
            "Delete knowledge entry preview ready. Approve to remove it.",
          preview: {
            question: entry?.question ?? "Selected knowledge entry",
            category: entry?.category ?? "general",
          },
          action: "execute_delete_knowledge_entry",
          confirmationData: input,
          requiresConfirmation: true,
        };
      } catch (error) {
        logError("[delete_knowledge_entry] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  get_tracked_keywords: tool({
    description: "Get currently tracked keywords for a location.",
    inputSchema: getTrackedKeywordsSchema,
    execute: async (input) => {
      try {
        const trackedKeywords = await db
          .select({
            id: keywords.id,
            keyword: keywords.term,
            createdAt: keywords.createdAt,
          })
          .from(keywords)
          .where(eq(keywords.locationId, input.locationId))
          .orderBy(desc(keywords.createdAt));

        return {
          success: true,
          locationId: input.locationId,
          keywords: trackedKeywords,
          count: trackedKeywords.length,
        };
      } catch (error) {
        logError("[get_tracked_keywords] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  add_tracked_keyword: tool({
    description: "Preview adding a tracked keyword to the insights tab.",
    inputSchema: AddTrackedKeywordSchema,
    execute: async (input) => ({
      success: true,
      message: "Keyword preview ready. Approve to start tracking it.",
      preview: {
        keyword: input.keyword.toLowerCase().trim(),
      },
      action: "execute_add_tracked_keyword",
      confirmationData: input,
      requiresConfirmation: true,
    }),
  }),

  delete_tracked_keyword: tool({
    description: "Preview removing a tracked keyword from the insights tab.",
    inputSchema: DeleteTrackedKeywordSchema,
    execute: async (input) => ({
      success: true,
      message: "Keyword removal preview ready. Approve to stop tracking it.",
      preview: {
        keyword: input.keyword.toLowerCase().trim(),
      },
      action: "execute_delete_tracked_keyword",
      confirmationData: input,
      requiresConfirmation: true,
    }),
  }),

  get_competitors: tool({
    description:
      "Get the currently tracked competitors for a location, including their latest comparison data.",
    inputSchema: getCompetitorsSchema,
    execute: async (input) => {
      try {
        const data = await getCompetitorComparison(input.locationId);

        return {
          success: true,
          locationId: input.locationId,
          yourBusiness: data.yourBusiness,
          competitors: data.competitors,
          count: Array.isArray(data.competitors) ? data.competitors.length : 0,
        };
      } catch (error) {
        logError("[get_competitors] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  search_competitors: tool({
    description:
      "Search Google Places for competitor candidates near the current location.",
    inputSchema: searchCompetitorsToolSchema,
    execute: async (input) => {
      try {
        const coordinates = await getLocationCoordinates(input.locationId);
        if (coordinates === null) {
          return {
            success: false,
            message:
              "This location does not have valid coordinates for competitor search.",
          };
        }

        const results = await searchCompetitors(input.query, {
          lat: coordinates.latitude,
          lng: coordinates.longitude,
        });
        const filteredResults = results.filter(
          (competitor) => competitor.id !== coordinates.googleLocationId,
        );

        return {
          success: true,
          locationId: input.locationId,
          query: input.query,
          competitors: filteredResults,
          count: filteredResults.length,
        };
      } catch (error) {
        logError("[search_competitors] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  add_competitor: tool({
    description:
      "Preview adding a competitor to the tracked competitor list for this location.",
    inputSchema: AddCompetitorToolSchema,
    execute: async (input) => ({
      success: true,
      message: "Competitor preview ready. Approve to start tracking it.",
      preview: {
        competitorName: input.name,
      },
      action: "execute_add_competitor",
      confirmationData: input,
      requiresConfirmation: true,
    }),
  }),

  remove_competitor: tool({
    description:
      "Preview removing a competitor from tracking before deleting it.",
    inputSchema: RemoveCompetitorToolSchema,
    execute: async (input) => {
      try {
        const [competitor] = await db
          .select({
            competitorName: competitorTracking.competitorName,
          })
          .from(competitorTracking)
          .where(
            and(
              eq(competitorTracking.id, input.trackingId),
              eq(competitorTracking.locationId, input.locationId),
            ),
          )
          .limit(1);

        return {
          success: true,
          message:
            "Competitor removal preview ready. Approve to stop tracking it.",
          preview: {
            competitorName: competitor?.competitorName ?? "Selected competitor",
          },
          action: "execute_remove_competitor",
          confirmationData: input,
          requiresConfirmation: true,
        };
      } catch (error) {
        logError("[remove_competitor] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  get_report_settings: tool({
    description: "Get the current scheduled report settings for this location.",
    inputSchema: getReportSettingsSchema,
    execute: async (input) => {
      try {
        const [report] = await db
          .select({
            id: scheduledReports.id,
            isActive: scheduledReports.isActive,
            recipients: scheduledReports.recipients,
            frequency: scheduledReports.frequency,
            nextSendAt: scheduledReports.nextSendAt,
            sendCount: scheduledReports.sendCount,
            reportName: scheduledReports.reportName,
          })
          .from(scheduledReports)
          .where(eq(scheduledReports.locationId, input.locationId))
          .limit(1);

        return {
          success: true,
          locationId: input.locationId,
          found: report !== undefined,
          settings: report ?? {
            isActive: false,
            recipients: [],
            frequency: "weekly",
          },
        };
      } catch (error) {
        logError("[get_report_settings] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  update_report_settings: tool({
    description:
      "Preview changes to the scheduled insights report before saving them.",
    inputSchema: UpdateReportSettingsToolSchema,
    execute: async (input) => ({
      success: true,
      message: "Report settings preview ready. Approve to save it.",
      preview: {
        isActive: input.isActive,
        recipients: input.recipients,
        frequency: input.frequency,
      },
      action: "execute_save_report_settings",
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

  get_geo_grid_status: tool({
    description:
      "Get the current geo-grid configuration and latest result for a tracked keyword.",
    inputSchema: getGeoGridStatusSchema,
    execute: async (input) => {
      try {
        const keywordRecord = await findKeywordForLocation(
          input.locationId,
          input.keyword,
        );

        if (keywordRecord === null) {
          return {
            success: false,
            message: "Tracked keyword not found for this location.",
          };
        }

        const [config] = await db
          .select({
            id: geoGridConfigs.id,
            gridSize: geoGridConfigs.gridSize,
            radiusKm: geoGridConfigs.radiusKm,
            centerLat: geoGridConfigs.centerLat,
            centerLng: geoGridConfigs.centerLng,
            checkFrequency: geoGridConfigs.checkFrequency,
            nextCheckAt: geoGridConfigs.nextCheckAt,
            isActive: geoGridConfigs.isActive,
            updatedAt: geoGridConfigs.updatedAt,
          })
          .from(geoGridConfigs)
          .where(eq(geoGridConfigs.keywordId, keywordRecord.id))
          .limit(1);

        if (config === undefined) {
          return {
            success: true,
            locationId: input.locationId,
            keyword: keywordRecord.term,
            configured: false,
            message: "Geo-grid is not configured for this keyword yet.",
          };
        }

        const [latestResult] = await db
          .select({
            id: geoGridResults.id,
            checkedAt: geoGridResults.checkedAt,
            coverageScore: geoGridResults.coverageScore,
            avgRank: geoGridResults.avgRank,
            top3Percentage: geoGridResults.top3Percentage,
            top10Percentage: geoGridResults.top10Percentage,
          })
          .from(geoGridResults)
          .where(eq(geoGridResults.configId, config.id))
          .orderBy(desc(geoGridResults.checkedAt))
          .limit(1);

        return {
          success: true,
          locationId: input.locationId,
          keyword: keywordRecord.term,
          configured: true,
          config,
          latestResult: latestResult ?? null,
        };
      } catch (error) {
        logError("[get_geo_grid_status] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  setup_geo_grid: tool({
    description:
      "Preview setting up or updating geo-grid tracking for a tracked keyword.",
    inputSchema: SetupGeoGridToolSchema,
    execute: async (input) => ({
      success: true,
      message: "Geo-grid setup preview ready. Approve to save it.",
      preview: {
        keyword: input.keyword.toLowerCase().trim(),
        gridSize: input.gridSize,
        radiusKm: input.radiusKm,
        centerLat: input.centerLat,
        centerLng: input.centerLng,
        checkFrequency: input.checkFrequency ?? "weekly",
      },
      action: "execute_setup_geo_grid",
      confirmationData: input,
      requiresConfirmation: true,
    }),
  }),

  run_geo_grid_check: tool({
    description:
      "Preview a manual geo-grid refresh for a tracked keyword before executing it.",
    inputSchema: RunGeoGridCheckToolSchema,
    execute: async (input) => ({
      success: true,
      message:
        "Geo-grid manual check preview ready. Approve to run the check now.",
      preview: {
        keyword: input.keyword.toLowerCase().trim(),
      },
      action: "execute_run_geo_grid_check",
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
