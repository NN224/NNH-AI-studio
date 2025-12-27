// app/auth/callback/route.ts
import { NextRequest, NextResponse } from "next/server";
import { handleGoogleCallbackAction } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  
  // الاحتفاظ بالمسار الأساسي لإعادة التوجيه الصحيحة
  const baseUrl = new URL(request.url).origin;

  try {
    if (error) {
      return NextResponse.redirect(
        `${baseUrl}/dashboard/settings?error=${encodeURIComponent(error)}`
      );
    }

    if (!code) {
      return NextResponse.redirect(
        `${baseUrl}/dashboard/settings?error=missing_code`
      );
    }

    // Safe Action expects an object with 'code' property
    const result = await handleGoogleCallbackAction({ code });

    if (!result.success) {
      return NextResponse.redirect(
        `${baseUrl}/dashboard/settings?error=${encodeURIComponent(result.error || "auth_failed")}`
      );
    }

    // Ensure onboarding flag is false for newly created users (idempotent)
    const supabase = createClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (authUser?.id) {
      await db
        .update(profiles)
        .set({ onboardingCompleted: false })
        .where(and(eq(profiles.id, authUser.id), eq(profiles.onboardingCompleted, false)));

      const profileRow = await db
        .select({ onboardingCompleted: profiles.onboardingCompleted })
        .from(profiles)
        .where(eq(profiles.id, authUser.id))
        .limit(1);

      const needsOnboarding = profileRow[0]?.onboardingCompleted === false;

      if (needsOnboarding) {
        return NextResponse.redirect(`${baseUrl}/onboarding?connected=1`);
      }
    }

    // النجاح! توجيه لصفحة الإعدادات لرؤية العلامة الخضراء
    return NextResponse.redirect(
      `${baseUrl}/dashboard/settings?success=google_connected`
    );

  } catch (err) {
    console.error("Callback route error:", err);
    return NextResponse.redirect(
      `${baseUrl}/dashboard/settings?error=server_error`
    );
  }
}