import { NextRequest, NextResponse } from "next/server";
import { getEmbeddingStatsAction } from "@/app/actions/embeddings";
import { createClient } from "@/lib/supabase/server";
import { applyRateLimit } from "@/lib/rate-limit";
import { getStatusCodeFromError } from "@/lib/api/error-utils";
import { z } from "zod";
import { logError } from '@/lib/logger/newrelic';

/**
 * API Endpoint Justification:
 * This endpoint remains as an API route (rather than Server Action only) to support:
 * - Future external integrations that may need RESTful access to embedding stats
 * - Client-side polling/real-time updates without full page refresh
 * - Independent rate-limiting layer for read-heavy operations
 */

const statsSchema = z.object({
  locationId: z.string().uuid(),
});

/**
 * GET /api/semantic-search/stats
 *
 * Get embedding statistics for a location (read-only).
 *
 * @param request - The incoming request object.
 * @returns Promise<NextResponse> JSON response with stats or error.
 * @example
 * GET /api/semantic-search/stats?locationId=123e4567-e89b-12d3-a456-426614174000
 * // Returns:
 * {
 *   "success": true,
 *   "data": { "total": 150, "indexed": 120, "pending": 30 }
 * }
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized", code: "AUTH_UNAUTHORIZED" },
        { status: 401 },
      );
    }

    const rateLimitResponse = await applyRateLimit(user.id, "search");
    if (rateLimitResponse) return rateLimitResponse;

    const { searchParams } = new URL(request.url);
    const params = Object.fromEntries(searchParams.entries());
    const validatedParams = statsSchema.parse(params);

    const result = await getEmbeddingStatsAction({
      locationId: validatedParams.locationId,
    });

    if (!result.success) {
      const message =
        "error" in result && typeof result.error === "string"
          ? result.error
          : "Failed to get stats";
      const statusCode = getStatusCodeFromError(message);
      return NextResponse.json(
        { success: false, error: message, code: "STATS_FETCH_FAILED" },
        { status: statusCode },
      );
    }

    return NextResponse.json({
      success: true,
      data: result.data,
    });
  } catch (error) {
    logError("Stats error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid query parameters",
          details: error.issues,
          code: "VALIDATION_ERROR",
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        code: "INTERNAL_SERVER_ERROR",
      },
      { status: 500 },
    );
  }
}
