import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { googleCategories } from "@/lib/db/schema";
import { getValidAccessToken } from "@/lib/google/api-client";
import { googleAccounts } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { createClient } from "@/lib/supabase/server";

interface Category {
  name: string;
  displayName: string;
}

// Internal API to sync Google categories to database
// Can be called manually or via cron job
export async function POST(request: NextRequest) {
  try {
    // Check for API key or admin auth
    const authHeader = request.headers.get("authorization");
    const apiKey = process.env.INTERNAL_API_KEY;
    
    // Allow if valid API key OR authenticated admin
    let accessToken: string | null = null;
    
    if (authHeader === `Bearer ${apiKey}` && apiKey) {
      // Use service account or first available Google account
      const anyAccount = await db.select().from(googleAccounts).limit(1);
      if (anyAccount.length > 0) {
        accessToken = await getValidAccessToken(anyAccount[0]);
      }
    } else {
      // Try user auth
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

    if (!accessToken) {
      return NextResponse.json({ error: "No valid Google token" }, { status: 401 });
    }

    // Get params
    const body = await request.json().catch(() => ({}));
    const regionCode = body.regionCode || "AE";
    const languageCode = body.languageCode || "en";

    // Fetch all categories from Google v1 API (no filter, get all)
    const allCategories: Category[] = [];
    let pageToken: string | undefined;
    let pageCount = 0;

    do {
      pageCount++;
      const url = new URL("https://mybusinessbusinessinformation.googleapis.com/v1/categories");
      url.searchParams.set("regionCode", regionCode);
      url.searchParams.set("languageCode", languageCode);
      url.searchParams.set("pageSize", "100");
      url.searchParams.set("view", "BASIC");
      if (pageToken) url.searchParams.set("pageToken", pageToken);

      const res = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!res.ok) {
        const errorText = await res.text();
        console.error("Google categories fetch failed:", res.status, errorText);
        throw new Error(`Google categories fetch failed: ${res.status}`);
      }

      const data = await res.json();
      
      const pageCategories = (data.categories ?? []).map((c: { name?: string; displayName?: string }) => ({
        name: c.name || "",
        displayName: c.displayName || "",
      }));
      
      allCategories.push(...pageCategories);
      console.log(`📦 Page ${pageCount}: +${pageCategories.length} categories (Total: ${allCategories.length})`);
      
      pageToken = data.nextPageToken;
    } while (pageToken);

    console.log(`Fetched ${allCategories.length} categories for ${regionCode}/${languageCode}`);

    // Upsert to database in batches
    const batchSize = 100;
    for (let i = 0; i < allCategories.length; i += batchSize) {
      const batch = allCategories.slice(i, i + batchSize);
      
      for (const cat of batch) {
        if (!cat.name) continue;
        
        await db
          .insert(googleCategories)
          .values({
            name: cat.name,
            displayName: cat.displayName,
            regionCode,
            languageCode,
          })
          .onConflictDoUpdate({
            target: googleCategories.name,
            set: {
              displayName: cat.displayName,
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
    console.error("[SYNC CATEGORIES]", err);
    return NextResponse.json(
      { error: "Sync failed", details: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
