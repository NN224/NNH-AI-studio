// app/auth/callback/route.ts
import { NextRequest, NextResponse } from "next/server";
import { handleGoogleCallbackAction } from "@/app/actions/auth";

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get("code");
    const error = searchParams.get("error");

    // Handle OAuth errors from Google
    if (error) {
      const errorDescription =
        searchParams.get("error_description") || "Unknown error";
      console.error("Google OAuth error:", error, errorDescription);
      return NextResponse.redirect(
        new URL(`/dashboard?error=${encodeURIComponent(errorDescription)}`, request.url)
      );
    }

    // Validate code parameter
    if (!code) {
      console.error("Missing authorization code in callback");
      return NextResponse.redirect(
        new URL("/dashboard?error=missing_code", request.url)
      );
    }

    // Process the callback
    const result = await handleGoogleCallbackAction(code);

    if (!result.success) {
      console.error("Callback action failed:", result.error);
      return NextResponse.redirect(
        new URL(
          `/dashboard?error=${encodeURIComponent(result.error || "auth_failed")}`,
          request.url
        )
      );
    }

    // Success - redirect to dashboard
    return NextResponse.redirect(
      new URL("/dashboard?success=google_connected", request.url)
    );
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error("Callback route error:", errorMessage);
    return NextResponse.redirect(
      new URL(
        `/dashboard?error=${encodeURIComponent("callback_error")}`,
        request.url
      )
    );
  }
}
