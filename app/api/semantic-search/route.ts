import { NextRequest, NextResponse } from "next/server";
import {
  semanticSearchReviewsAction,
  semanticSearchKnowledgeBaseAction,
  generateReviewEmbeddingsAction,
  generateKnowledgeBaseEmbeddingsAction,
  getEmbeddingStatsAction,
} from "@/app/actions/embeddings";
import { createClient } from "@/lib/supabase/server";
import { applyRateLimit } from "@/lib/rate-limit";
import { z } from "zod";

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

const statsSchema = z.object({
  locationId: z.string().uuid(),
});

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
export async function GET(request: NextRequest) {
  try {
    // 1. Authentication check
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

    if (!result.success) {
      return NextResponse.json(
        {
          error:
            (result as unknown as { message?: string }).message ||
            "Search failed",
        },
        { status: 500 },
      );
    }

    const data = result.data as
      | { results?: unknown[]; fromCache?: boolean }
      | undefined;
    return NextResponse.json({
      success: true,
      data: data?.results,
      fromCache: data?.fromCache || false,
      type: validatedParams.type,
    });
  } catch (error) {
    console.error("Semantic search error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid query parameters",
          details: (error as unknown as { errors?: unknown[] }).errors,
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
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
export async function POST(request: NextRequest) {
  try {
    // 1. Authentication check
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

    if (!result.success) {
      return NextResponse.json(
        {
          error:
            (result as unknown as { message?: string }).message ||
            "Embedding generation failed",
        },
        { status: 500 },
      );
    }

    const genData = result.data as
      | { message?: string; processed?: number }
      | undefined;
    return NextResponse.json({
      success: true,
      message: genData?.message,
      processed: genData?.processed,
      type: validatedBody.type,
    });
  } catch (error) {
    console.error("Embedding generation error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid request body",
          details: (error as unknown as { errors?: unknown[] }).errors,
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

/**
 * PUT /api/semantic-search/stats
 *
 * Get embedding statistics for a location
 *
 * Query Parameters:
 * - locationId: Location UUID
 */
export async function PUT(request: NextRequest) {
  try {
    // 1. Authentication check
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Rate limiting (by user ID)
    const rateLimitResponse = await applyRateLimit(user.id, "search");
    if (rateLimitResponse) return rateLimitResponse;

    const { searchParams } = new URL(request.url);
    const params = Object.fromEntries(searchParams.entries());

    // Parse and validate query parameters
    const validatedParams = statsSchema.parse(params);

    const result = await getEmbeddingStatsAction({
      locationId: validatedParams.locationId,
    });

    if (!result.success) {
      return NextResponse.json(
        {
          error:
            (result as unknown as { message?: string }).message ||
            "Failed to get stats",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      data: result.data,
    });
  } catch (error) {
    console.error("Stats error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid query parameters",
          details: (error as unknown as { errors?: unknown[] }).errors,
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
