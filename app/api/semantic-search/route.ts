import { NextRequest, NextResponse } from "next/server";
import {
  semanticSearchReviewsAction,
  semanticSearchKnowledgeBaseAction,
  generateReviewEmbeddingsAction,
  generateKnowledgeBaseEmbeddingsAction,
  type SemanticSearchActionResult,
  type GenerateEmbeddingsActionResult,
} from "@/app/actions/embeddings";
import type { ActionState } from "@/lib/safe-action";
import { createClient } from "@/lib/supabase/server";
import { applyRateLimit } from "@/lib/rate-limit";
import { getStatusCodeFromError } from "@/lib/api/error-utils";
import {
  assertFeature,
  FeatureNotAvailableError,
  QuotaExceededError,
} from "@/lib/billing-gate";
import { z } from "zod";
import { logError } from "@/lib/logger";

function isActionFailure(
  result: ActionState<unknown>,
): result is ActionState<never> & { success: false } {
  return result.success === false;
}

const searchSchema = z.object({
  query: z.string().min(1).max(1000),
  locationId: z.string().uuid(),
  type: z.enum(["reviews", "knowledge-base"]).default("reviews"),
  limit: z.coerce.number().min(1).max(50).default(10),
  threshold: z.coerce.number().min(0).max(1).default(0.7),
  useCache: z
    .string()
    .default("true")
    .transform((val) => val === "true"),
});

const generateEmbeddingsSchema = z.object({
  locationId: z.string().uuid(),
  type: z.enum(["reviews", "knowledge-base"]).default("reviews"),
  batchSize: z.coerce.number().min(1).max(10).default(5),
});

function billingErrorResponse(error: unknown): NextResponse | null {
  if (error instanceof QuotaExceededError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
        requiredPlan: error.requiredPlan,
        currentPlan: error.currentPlan,
        quota: error.quota,
        limit: error.limit,
        used: error.used,
        upgradeUrl: "/pricing",
      },
      { status: 403 },
    );
  }
  if (error instanceof FeatureNotAvailableError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
        requiredPlan: error.requiredPlan,
        currentPlan: error.currentPlan,
        feature: error.feature,
        upgradeUrl: "/pricing",
      },
      { status: 403 },
    );
  }
  return null;
}

/**
 * GET /api/semantic-search
 *
 * Perform semantic search across reviews or knowledge base
 *
 * Query Parameters:
 * - query: Search query text
 * - locationId: Location UUID
 * - type: "reviews" | "knowledge-base"
 * - limit: Number of results (default: 10)
 * - threshold: Similarity threshold (default: 0.7)
 * - useCache: Whether to use cache (default: true)
 */

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // 1. Authentication check
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized", code: "AUTH_UNAUTHORIZED" },
        { status: 401 },
      );
    }

    try {
      await assertFeature(user.id, "semanticSearch");
    } catch (error) {
      const billingResponse = billingErrorResponse(error);
      if (billingResponse !== null) return billingResponse;
      throw error;
    }

    // 2. Rate limiting (by user ID)
    const rateLimitResponse = await applyRateLimit(user.id, "search");
    if (rateLimitResponse) return rateLimitResponse;

    const { searchParams } = new URL(request.url);
    const params = Object.fromEntries(searchParams.entries());

    // Parse and validate query parameters
    const validatedParams = searchSchema.parse(params);

    let result;

    if (validatedParams.type === "reviews") {
      result = await semanticSearchReviewsAction({
        locationId: validatedParams.locationId,
        query: validatedParams.query,
        limit: validatedParams.limit,
        threshold: validatedParams.threshold,
        useCache: validatedParams.useCache,
      });
    } else {
      result = await semanticSearchKnowledgeBaseAction({
        locationId: validatedParams.locationId,
        query: validatedParams.query,
        limit: validatedParams.limit,
        threshold: validatedParams.threshold,
        useCache: validatedParams.useCache,
      });
    }

    if (isActionFailure(result)) {
      const message = result.error ?? "Search failed";
      const statusCode = getStatusCodeFromError(message);
      return NextResponse.json(
        { error: message, code: "SEARCH_FAILED" },
        { status: statusCode },
      );
    }

    const data: SemanticSearchActionResult | undefined = result.data;
    return NextResponse.json({
      success: true,
      data: data?.results,
      fromCache: data?.fromCache ?? false,
      type: validatedParams.type,
    });
  } catch (error) {
    logError("Semantic search error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid query parameters",
          details: error.issues,
          code: "VALIDATION_ERROR",
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Internal server error", code: "INTERNAL_SERVER_ERROR" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/semantic-search
 *
 * Generate embeddings for reviews or knowledge base entries
 *
 * Body:
 * - locationId: Location UUID
 * - type: "reviews" | "knowledge-base"
 * - batchSize: Number of items to process (default: 5)
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // 1. Authentication check
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized", code: "AUTH_UNAUTHORIZED" },
        { status: 401 },
      );
    }

    try {
      await assertFeature(user.id, "semanticSearch");
    } catch (error) {
      const billingResponse = billingErrorResponse(error);
      if (billingResponse !== null) return billingResponse;
      throw error;
    }

    // 2. Rate limiting (strict - embedding generation is expensive)
    const rateLimitResponse = await applyRateLimit(user.id, "strict");
    if (rateLimitResponse) return rateLimitResponse;

    const body = await request.json();

    // Parse and validate request body
    const validatedBody = generateEmbeddingsSchema.parse(body);

    let result;

    if (validatedBody.type === "reviews") {
      result = await generateReviewEmbeddingsAction({
        locationId: validatedBody.locationId,
        batchSize: validatedBody.batchSize,
      });
    } else {
      result = await generateKnowledgeBaseEmbeddingsAction({
        locationId: validatedBody.locationId,
        batchSize: validatedBody.batchSize,
      });
    }

    if (isActionFailure(result)) {
      const message = result.error ?? "Embedding generation failed";
      const statusCode = getStatusCodeFromError(message);
      return NextResponse.json(
        { error: message, code: "EMBEDDING_GENERATION_FAILED" },
        { status: statusCode },
      );
    }

    const genData: GenerateEmbeddingsActionResult | undefined = result.data;
    return NextResponse.json({
      success: true,
      message: genData?.message,
      processed: genData?.processed,
      type: validatedBody.type,
    });
  } catch (error) {
    logError("Embedding generation error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid request body",
          details: error.issues,
          code: "VALIDATION_ERROR",
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Internal server error", code: "INTERNAL_SERVER_ERROR" },
      { status: 500 },
    );
  }
}
