// app/auth/callback/route.ts
import { NextRequest, NextResponse } from "next/server";
import { handleGoogleCallbackAction } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  // الاحتفاظ بالمسار الأساسي لإعادة التوجيه الصحيحة
  // Use NEXT_PUBLIC_APP_URL for production, fallback to request origin for local dev
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;

  try {
    if (error) {
      return NextResponse.redirect(
        `${baseUrl}/dashboard/settings?error=${encodeURIComponent(error)}`,
      );
    }

    if (!code) {
      return NextResponse.redirect(
        `${baseUrl}/dashboard/settings?error=missing_code`,
      );
    }

    // Safe Action expects an object with 'code' property
    const result = await handleGoogleCallbackAction({ code });

    if (!result.success) {
      return NextResponse.redirect(
        `${baseUrl}/dashboard/settings?error=${encodeURIComponent(result.error || "auth_failed")}`,
      );
    }

    // Always redirect to onboarding after Google OAuth to ensure sync flow runs
    // This guarantees users see the sync progress and empty state handling
    const supabase = createClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (authUser?.id) {
      // Reset onboarding status to force the sync flow
      await db
        .update(profiles)
        .set({ onboardingCompleted: false, updatedAt: new Date() })
        .where(eq(profiles.id, authUser.id));

      // Always go to onboarding after OAuth - let the sync flow determine next steps
      return NextResponse.redirect(`${baseUrl}/onboarding?connected=1`);
    }

    // النجاح! توجيه لصفحة الإعدادات لرؤية العلامة الخضراء
    return NextResponse.redirect(
      `${baseUrl}/dashboard/settings?success=google_connected`,
    );
  } catch (err) {
    console.error("Callback route error:", err);
    return NextResponse.redirect(
      `${baseUrl}/dashboard/settings?error=server_error`,
    );
  }
}
