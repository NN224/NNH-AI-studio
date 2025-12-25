import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { googleAccounts } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getOAuth2Client } from "@/lib/google/auth";
import { getValidAccessToken } from "@/lib/google/api-client";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const regionCode = searchParams.get("regionCode") || "AE";
    const languageCode = searchParams.get("languageCode") || "en";

    if (!search || search.length < 2) {
      return NextResponse.json({ categories: [] });
    }

    // 1. Get authenticated user
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Get Google account
    const googleAccount = await db
      .select()
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return NextResponse.json({ error: "No Google account" }, { status: 400 });
    }

    // 3. Get valid access token
    const accessToken = await getValidAccessToken(googleAccount[0]);

    if (!accessToken) {
      return NextResponse.json({ error: "Token expired" }, { status: 401 });
    }

    // 4. Initialize Google API
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({ access_token: accessToken });

    const mybusinessbusinessinformation = google.mybusinessbusinessinformation({
      version: "v1",
      auth: oauth2Client,
    });

    // 5. Search categories
    // Note: filter format is "displayname=value" (lowercase, no quotes)
    // See: https://developers.google.com/my-business/content/services
    const response = await mybusinessbusinessinformation.categories.list({
      regionCode,
      languageCode,
      filter: `displayname=${search}`,
      pageSize: 20,
    });

    const categories = (response.data.categories || []).map((cat) => ({
      name: cat.name || "",
      displayName: cat.displayName || "",
    }));

    return NextResponse.json({ categories });
  } catch (error) {
    console.error("Categories search error:", error);
    return NextResponse.json(
      { error: "Failed to search categories" },
      { status: 500 }
    );
  }
}
