import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { googleCategories } from "@/lib/db/schema";
import { getValidAccessToken } from "@/lib/google/api-client";
import { googleAccounts } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";
import { createClient } from "@/lib/supabase/server";
import { timingSafeEqual } from "crypto";
import { logError } from "@/lib/logger";
import { isOwnerEmail } from "@/lib/config/owner";

// Category names are shared across every tenant, so only known locales may be synced
const ALLOWED_LANGUAGE_CODES = new Set(["en", "ar"]);
const ALLOWED_REGION_CODES = new Set(["AE"]);

interface Category {
  name: string;
  displayName: string;
}

// Internal API to sync Google categories to database
// Can be called manually or via cron job
export async function POST(
  request: NextRequest,
): Promise<NextResponse<Record<string, unknown>>> {
  try {
    // Check for API key or admin auth
    const authHeader = request.headers.get("authorization");
    const apiKey = process.env.INTERNAL_API_KEY;

    // Allow if valid API key OR authenticated admin
    let accessToken: string | null = null;

    const expectedAuth = `Bearer ${apiKey}`;
    const authHeaderVal = authHeader ?? "";
    const isValidApiKey =
      (apiKey ?? "").trim() !== "" &&
      authHeaderVal.trim() !== "" &&
      authHeaderVal.length === expectedAuth.length &&
      timingSafeEqual(Buffer.from(authHeaderVal), Buffer.from(expectedAuth));

    if (isValidApiKey) {
      // Use service account or first available Google account
      const anyAccount = await db.select().from(googleAccounts).limit(1);
      if (anyAccount.length > 0) {
        accessToken = await getValidAccessToken(anyAccount[0]);
      }
    } else {
      // Try user auth
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user === null || user === undefined) {
        return NextResponse.json(
          { error: "Unauthorized", code: "AUTH_UNAUTHORIZED" },
          { status: 401 },
        );
      }

      // Synced names overwrite global categories for all tenants: owner only
      if (!isOwnerEmail(user.email)) {
        return NextResponse.json(
          { error: "Forbidden", code: "AUTH_FORBIDDEN" },
          { status: 403 },
        );
      }

      const googleAccount = await db
        .select()
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id))
        .limit(1);

      if (googleAccount.length > 0) {
        accessToken = await getValidAccessToken(googleAccount[0]);
      }
    }

    if ((accessToken ?? "").trim() === "") {
      return NextResponse.json(
        { error: "No valid Google token", code: "AUTH_UNAUTHORIZED" },
        { status: 401 },
      );
    }

    // Get params
    const body = await request.json().catch(() => ({}));
    const regionCode: unknown = body.regionCode ?? "AE";
    const languageCode: unknown = body.languageCode ?? "en";
    if (
      typeof regionCode !== "string" ||
      typeof languageCode !== "string" ||
      !ALLOWED_REGION_CODES.has(regionCode) ||
      !ALLOWED_LANGUAGE_CODES.has(languageCode)
    ) {
      return NextResponse.json(
        { error: "Unsupported regionCode or languageCode" },
        { status: 400 },
      );
    }

    // Fetch all categories from Google v1 API (no filter, get all)
    const allCategories: Category[] = [];
    let pageToken: string | undefined;

    do {
      const url = new URL(
        "https://mybusinessbusinessinformation.googleapis.com/v1/categories",
      );
      url.searchParams.set("regionCode", regionCode);
      url.searchParams.set("languageCode", languageCode);
      url.searchParams.set("pageSize", "100");
      url.searchParams.set("view", "BASIC");
      if ((pageToken ?? "").trim() !== "")
        url.searchParams.set("pageToken", pageToken as string);

      const res = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!res.ok) {
        const errorText = await res.text();
        logError("Google categories fetch failed", new Error(errorText), {
          status: res.status,
        });
        throw new Error(`Google categories fetch failed: ${res.status}`);
      }

      const data = await res.json();

      const pageCategories = (data.categories ?? []).map(
        (c: { name?: string; displayName?: string }) => ({
          name: c.name ?? "",
          displayName: c.displayName ?? "",
        }),
      );

      allCategories.push(...pageCategories);

      pageToken = data.nextPageToken;
    } while ((pageToken ?? "").trim() !== "");

    // Upsert to database in batches
    const batchSize = 100;
    for (let i = 0; i < allCategories.length; i += batchSize) {
      const batch = allCategories.slice(i, i + batchSize);

      const values = batch
        .filter((cat) => (cat.name ?? "").trim() !== "")
        .map((cat) => ({
          name: cat.name,
          displayName: cat.displayName,
          regionCode,
          languageCode,
        }));

      if (values.length > 0) {
        await db
          .insert(googleCategories)
          .values(values)
          .onConflictDoUpdate({
            target: googleCategories.name,
            set: {
              displayName: sql`excluded.display_name`,
              updatedAt: new Date(),
            },
          });
      }
    }

    return NextResponse.json({
      success: true,
      count: allCategories.length,
      regionCode,
      languageCode,
    });
  } catch (err) {
    logError("[SYNC CATEGORIES] full error:", err);
    return NextResponse.json(
      { code: "SYNC_FAILED", error: "Sync failed" },
      { status: 500 },
    );
  }
}
