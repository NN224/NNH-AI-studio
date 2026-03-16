// app/auth/callback/route.ts
import { NextRequest, NextResponse } from "next/server";
import { handleGoogleCallbackAction } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getAppUrl } from "@/lib/utils";
import { logError } from "@/lib/logger";
import {
  SETTINGS_CONNECTED_PATH,
  appendQueryParam,
  resolveGoogleOAuthNextPath,
} from "@/lib/auth/redirect-utils";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const state = searchParams.get("state");

  // Use centralized getAppUrl for consistent URL handling
  const baseUrl = getAppUrl(request.url);

  try {
    if ((error ?? "").trim() !== "") {
      return NextResponse.redirect(
        `${baseUrl}${appendQueryParam(SETTINGS_CONNECTED_PATH, "error", error ?? "unknown")}`,
      );
    }

    if ((code ?? "").trim() === "") {
      return NextResponse.redirect(
        `${baseUrl}${appendQueryParam(SETTINGS_CONNECTED_PATH, "error", "missing_code")}`,
      );
    }

    // Safe Action expects an object with 'code' property (code validated above)
    const result = await handleGoogleCallbackAction({ code: code as string });

    if (!result.success) {
      const errMsg = result.error ?? "auth_failed";
      return NextResponse.redirect(
        `${baseUrl}/dashboard/settings?error=${encodeURIComponent(errMsg)}`,
      );
    }

    // Always redirect to onboarding after Google OAuth to ensure sync flow runs
    // This guarantees users see the sync progress and empty state handling
    const supabase = await createClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    const uid = authUser?.id;
    const uidStr = (uid ?? "").trim();
    if (uidStr !== "") {
      const profile = await db.query.profiles.findFirst({
        where: eq(profiles.id, uidStr),
        columns: {
          onboardingCompleted: true,
        },
      });
      const nextPath = resolveGoogleOAuthNextPath(
        state,
        profile?.onboardingCompleted === true,
      );

      if (nextPath.startsWith("/onboarding")) {
        await db
          .update(profiles)
          .set({ onboardingCompleted: false, updatedAt: new Date() })
          .where(eq(profiles.id, uidStr));
      }

      return NextResponse.redirect(`${baseUrl}${nextPath}`);
    }

    // النجاح! توجيه لصفحة الإعدادات لرؤية العلامة الخضراء
    return NextResponse.redirect(`${baseUrl}${SETTINGS_CONNECTED_PATH}`);
  } catch (err) {
    logError("Callback route error:", err);
    return NextResponse.redirect(
      `${baseUrl}${appendQueryParam(SETTINGS_CONNECTED_PATH, "error", "server_error")}`,
    );
  }
}
