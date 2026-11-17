// app/actions/assistant-reports/ai-loaders.ts
// Report kinds a model writes: the quota is checked first, and usage is returned for the
// factory to log only after the report is saved.
import "server-only";
import { getLocale } from "next-intl/server";
import type { ActionContext } from "@/lib/safe-action";
import { UserFacingError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { assertQuota } from "@/lib/billing-gate";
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
  PostingPlanContent,
  ReviewAnalysisContent,
} from "@/lib/assistant/reports/types";
import { getReviewAnalysisSource } from "@/app/data/review-analysis-source";
import { getPostingPlanSource } from "@/app/data/posting-plan-source";
import { LOCATION_DENIED, type LoadedReport } from "./factory";

// English values of action_errors keys, translated by the safe-action wrapper.
const TOO_FEW_REVIEWS =
  "There are fewer than 5 reviews with text to analyse. Create this report again when more guests have written reviews.";
const ANALYSIS_FAILED =
  "The review analysis could not be completed. Nothing was saved or counted. Please try again.";
const PLAN_FAILED =
  "The posting plan could not be written. Nothing was saved or counted. Please try again.";

export async function loadReviewAnalysisContent(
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

export async function loadPostingPlanContent(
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
