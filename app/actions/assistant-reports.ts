"use server";

import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { assistantReports, locations } from "@/lib/db/schema";
import {
  createSafeAction,
  type ActionContext,
  type ActionState,
} from "@/lib/safe-action";
import { UserFacingError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { assertQuota } from "@/lib/billing-gate";
import { trackAIUsage } from "@/lib/ai/track-usage";
import { buildLocalBusinessSchema } from "@/lib/assistant/reports/local-business-schema";
import { buildAudit } from "@/lib/assistant/reports/audit";
import { catalogueEntry } from "@/lib/assistant/reports/catalogue";
import {
  buildReviewAnalysisStats,
  REVIEW_ANALYSIS_LIMITS,
  verifyReviewAnalysis,
} from "@/lib/assistant/reports/review-analysis";
import { runReviewAnalysisModel } from "@/lib/assistant/reports/review-analysis-model";
import {
  planMaterial,
  planSlotDates,
  POSTING_PLAN_LIMITS,
  verifyPostingPlan,
} from "@/lib/assistant/reports/posting-plan";
import { runPostingPlanModel } from "@/lib/assistant/reports/posting-plan-model";
import type {
  AuditReportContent,
  CategoryCheckContent,
  PostingPlanContent,
  ReportKind,
  ReviewAnalysisContent,
  SchemaReportContent,
  SearchTermsReportContent,
} from "@/lib/assistant/reports/types";
import { getAuditReportFacts } from "@/app/data/audit-report-facts";
import { getSearchTermsReportSource } from "@/app/data/search-terms-report-source";
import { getCategoryCheckContent } from "@/app/data/category-check-source";
import { getReviewAnalysisSource } from "@/app/data/review-analysis-source";
import { getPostingPlanSource } from "@/app/data/posting-plan-source";

const LOCATION_DENIED =
  "Location not found or you don't have permission to modify it.";
// English values of action_errors keys, translated by the safe-action wrapper.
const TOO_FEW_REVIEWS =
  "There are fewer than 5 reviews with text to analyse. Create this report again when more guests have written reviews.";
const ANALYSIS_FAILED =
  "The review analysis could not be completed. Nothing was saved or counted. Please try again.";
const PLAN_FAILED =
  "The posting plan could not be written. Nothing was saved or counted. Please try again.";
const TERMS_FAILED =
  "Google's search terms could not be loaded. Nothing was saved. Please try again in a few minutes.";
const TERMS_NONE =
  "Google has no search terms for your profile in the last three months. Nothing was saved.";

const firstText = (...values: unknown[]): string | null =>
  values.find(
    (value): value is string =>
      typeof value === "string" && value.trim() !== "",
  ) ?? null;

type ReportContent =
  | SchemaReportContent
  | AuditReportContent
  | ReviewAnalysisContent
  | PostingPlanContent
  | SearchTermsReportContent
  | CategoryCheckContent;

/** Tokens of the model call behind a report; logged once the report is saved. */
interface ReportUsage {
  modelName: string;
  tokensInput: number;
  tokensOutput: number;
  cachedInputTokens: number | undefined;
  metadata: Record<string, unknown>;
}

interface LoadedReport<TContent> {
  content: TContent;
  /** Only for kinds that call a model; also counts against aiReportsPerMonth. */
  usage?: ReportUsage;
}

const locationInput = z.object({ locationId: z.string().uuid() });

async function loadSchemaContent(
  ctx: ActionContext,
  locationId: string,
): Promise<LoadedReport<SchemaReportContent>> {
  const [location] = await ctx.db
    .select({
      locationName: locations.locationName,
      description: locations.description,
      websiteUrl: locations.websiteUrl,
      phone: locations.phone,
      primaryCategoryId: locations.primaryCategoryId,
      address: locations.address,
      latitude: locations.latitude,
      longitude: locations.longitude,
      regularHours: locations.regularHours,
      coverUrl: locations.coverUrl,
      logoUrl: locations.logoUrl,
      supabaseCoverUrl: locations.supabaseCoverUrl,
      supabaseLogoUrl: locations.supabaseLogoUrl,
      socialProfiles: locations.socialProfiles,
      metadata: locations.metadata,
    })
    .from(locations)
    .where(eq(locations.id, locationId))
    .limit(1);
  if (location === undefined) throw new UserFacingError(LOCATION_DENIED);

  const meta = (location.metadata ?? {}) as {
    coverUrl?: unknown;
    logoUrl?: unknown;
  };
  const content = buildLocalBusinessSchema({
    ...location,
    coverUrl: firstText(
      location.supabaseCoverUrl,
      location.coverUrl,
      meta.coverUrl,
    ),
    logoUrl: firstText(
      location.supabaseLogoUrl,
      location.logoUrl,
      meta.logoUrl,
    ),
  });
  return { content };
}

async function loadAuditContent(
  _ctx: ActionContext,
  locationId: string,
): Promise<LoadedReport<AuditReportContent>> {
  const facts = await getAuditReportFacts(locationId);
  if (facts === null) throw new UserFacingError(LOCATION_DENIED);
  return { content: buildAudit(facts) };
}

async function loadReviewAnalysisContent(
  ctx: ActionContext,
  locationId: string,
): Promise<LoadedReport<ReviewAnalysisContent>> {
  await assertQuota(ctx.user.id, "aiReportsPerMonth");
  const source = await getReviewAnalysisSource(ctx.user.id, locationId);
  if (source === null) throw new UserFacingError(LOCATION_DENIED);
  if (source.rows.length < REVIEW_ANALYSIS_LIMITS.minReviews) {
    throw new UserFacingError(TOO_FEW_REVIEWS);
  }
  const locale = (await getLocale()) === "ar" ? "ar" : "en";
  const generation = await runReviewAnalysisModel(source.rows, locale).catch(
    (error: unknown) => {
      logger.warn({
        action: "reviewAnalysisReport",
        locationId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw new UserFacingError(ANALYSIS_FAILED);
    },
  );
  const verified = verifyReviewAnalysis(generation.output, source.rows);
  const { output, ...usage } = generation;
  return {
    content: {
      stats: buildReviewAnalysisStats(
        source.rows,
        source.totals,
        source.rating,
      ),
      ...verified,
    },
    usage: {
      ...usage,
      metadata: {
        report: "review_analysis",
        locale,
        reviewsRead: source.rows.length,
        themesFromModel: output.complaints.length + output.praise.length,
        themesKept: verified.complaints.length + verified.praise.length,
      },
    },
  };
}

async function loadPostingPlanContent(
  ctx: ActionContext,
  locationId: string,
): Promise<LoadedReport<PostingPlanContent>> {
  await assertQuota(ctx.user.id, "aiReportsPerMonth");
  const source = await getPostingPlanSource(locationId);
  if (source === null) throw new UserFacingError(LOCATION_DENIED);
  const locale = (await getLocale()) === "ar" ? "ar" : "en";
  const { start, dates } = planSlotDates(new Date());
  const fail = (reason: string): never => {
    logger.warn({ action: "postingPlanReport", locationId, error: reason });
    throw new UserFacingError(PLAN_FAILED);
  };
  const generation = await runPostingPlanModel(source, dates, locale).catch(
    (error: unknown) =>
      fail(error instanceof Error ? error.message : String(error)),
  );
  const items = verifyPostingPlan(
    generation.output,
    {
      material: planMaterial(source),
      recentPosts: source.recentPosts,
      allowEmojis: source.allowEmojis,
      neverMention: source.neverMention,
    },
    dates,
  );
  // Nothing saved, nothing counted: usage is logged only after a report is saved.
  if (items.length < POSTING_PLAN_LIMITS.minPosts) {
    fail(
      `only ${items.length} of ${generation.output.posts.length} posts passed`,
    );
  }
  const { output, ...usage } = generation;
  return {
    content: { start, items },
    usage: {
      ...usage,
      metadata: {
        report: "posting_plan",
        locale,
        postsFromModel: output.posts.length,
        postsKept: items.length,
        searchTerms: source.searchTerms.length,
      },
    },
  };
}

// No AI: Google's own terms, never counted against aiReportsPerMonth.
async function loadSearchTermsContent(
  _ctx: ActionContext,
  locationId: string,
): Promise<LoadedReport<SearchTermsReportContent>> {
  const source = await getSearchTermsReportSource(locationId);
  if (source === null) throw new UserFacingError(LOCATION_DENIED);
  if (source.status === "ok") return { content: source.content };
  throw new UserFacingError(
    source.status === "failed" ? TERMS_FAILED : TERMS_NONE,
  );
}

async function loadCategoryCheckContent(
  _ctx: ActionContext,
  locationId: string,
): Promise<LoadedReport<CategoryCheckContent>> {
  const content = await getCategoryCheckContent(locationId);
  if (content === null) throw new UserFacingError(LOCATION_DENIED);
  return { content };
}

// A saved report stays saved even if its usage row cannot be written.
async function logReportUsage(
  ctx: ActionContext,
  locationId: string,
  reportId: string,
  usage: ReportUsage,
): Promise<void> {
  try {
    await trackAIUsage({
      userId: ctx.user.id,
      locationId,
      actionType: "report",
      modelName: usage.modelName,
      tokensInput: usage.tokensInput,
      tokensOutput: usage.tokensOutput,
      cachedInputTokens: usage.cachedInputTokens,
      metadata: { ...usage.metadata, reportId },
    });
  } catch (error) {
    logger.warn({
      action: "reportUsage",
      reportId,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

/** One server action per report kind: same ownership rule, same saving; only the content differs. */
function createReportAction<TContent extends ReportContent>(
  kind: ReportKind,
  load: (
    ctx: ActionContext,
    locationId: string,
  ) => Promise<LoadedReport<TContent>>,
): (input: { locationId: string }) => Promise<ActionState<{ id: string }>> {
  return createSafeAction(
    locationInput,
    async ({ locationId }, ctx): Promise<{ id: string }> => {
      // Also refuses a profile not live on Google (action_errors.not_live_on_google).
      if ((await ctx.helpers.verifyLocationOwnership(locationId)) !== true) {
        throw new UserFacingError(LOCATION_DENIED);
      }
      const { content, usage } = await load(ctx, locationId);
      const entry = catalogueEntry(kind);
      const locale = await getLocale();
      const t = await getTranslations({
        locale,
        namespace: "assistant_reports",
      });
      const [report] = await ctx.db
        .insert(assistantReports)
        .values({
          userId: ctx.user.id,
          locationId,
          kind,
          title: entry === undefined ? kind : t(entry.titleKey),
          locale,
          status: "ready",
          content,
        })
        .returning({ id: assistantReports.id });
      if (usage !== undefined) {
        await logReportUsage(ctx, locationId, report.id, usage);
      }

      revalidatePath(`/dashboard/locations/${locationId}/assistant`);
      return { id: report.id };
    },
  );
}

export const createSchemaReportAction = createReportAction(
  "schema",
  loadSchemaContent,
);

export const createAuditReportAction = createReportAction(
  "audit",
  loadAuditContent,
);

export const createReviewAnalysisReportAction = createReportAction(
  "review_analysis",
  loadReviewAnalysisContent,
);

export const createPostingPlanReportAction = createReportAction(
  "posting_plan",
  loadPostingPlanContent,
);

export const createSearchTermsReportAction = createReportAction(
  "search_terms",
  loadSearchTermsContent,
);

export const createCategoryCheckReportAction = createReportAction(
  "categories",
  loadCategoryCheckContent,
);

export const deleteReportAction = createSafeAction(
  z.object({ reportId: z.string().uuid() }),
  async ({ reportId }, ctx): Promise<{ id: string }> => {
    const [report] = await ctx.db
      .select({ locationId: assistantReports.locationId })
      .from(assistantReports)
      .where(
        and(
          eq(assistantReports.id, reportId),
          eq(assistantReports.userId, ctx.user.id),
        ),
      )
      .limit(1);
    if (report === undefined) throw new UserFacingError("Report not found");

    // Deleting must work even when Google no longer reports the profile live.
    const owns = await ctx.helpers.verifyLocationOwnership(report.locationId, {
      allowNotLive: true,
    });
    if (!owns) throw new UserFacingError("Report not found");

    await ctx.db
      .delete(assistantReports)
      .where(
        and(
          eq(assistantReports.id, reportId),
          eq(assistantReports.userId, ctx.user.id),
        ),
      );

    revalidatePath(`/dashboard/locations/${report.locationId}/assistant`);
    return { id: reportId };
  },
);
