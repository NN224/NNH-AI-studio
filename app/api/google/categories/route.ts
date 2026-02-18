import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { googleCategories } from "@/lib/db/schema";
import { ilike, and, eq } from "drizzle-orm";
import { applyRateLimit, getClientIp } from "@/lib/rate-limit";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    // Rate limiting by IP (public endpoint)
    const clientIp = getClientIp(req);
    const rateLimitResponse = await applyRateLimit(clientIp, "public");
    if (rateLimitResponse) return rateLimitResponse;

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim();
    const regionCode = searchParams.get("regionCode") ?? "AE";
    const languageCode = searchParams.get("languageCode") ?? "en";

    if ((search ?? "").trim() === "" || (search?.length ?? 0) < 1) {
      return NextResponse.json({ categories: [] });
    }

    // Search in database (case-insensitive, matches anywhere)
    const results = await db
      .select({
        name: googleCategories.name,
        displayName: googleCategories.displayName,
      })
      .from(googleCategories)
      .where(
        and(
          ilike(googleCategories.displayName, `%${search}%`),
          eq(googleCategories.regionCode, regionCode),
          eq(googleCategories.languageCode, languageCode),
        ),
      )
      .limit(20);

    return NextResponse.json({ categories: results });
  } catch (error) {
    logError("Categories search error:", error);
    return NextResponse.json(
      { error: "Failed to search categories" },
      { status: 500 },
    );
  }
}
