// app/auth/callback/route.ts
import { NextRequest, NextResponse } from "next/server";
import { handleGoogleCallbackAction } from "@/app/actions/auth";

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