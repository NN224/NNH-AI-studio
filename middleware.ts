import { type NextRequest, type NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest): Promise<NextResponse> {
  // Get the response from session update
  const response = await updateSession(request);

  // Add pathname header for layout to detect current page (avoid redirect loops)
  if (response !== null && response !== undefined) {
    response.headers.set("x-pathname", request.nextUrl.pathname);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * تطبيق الميدل وير على كل المسارات ما عدا:
     * - /api/inngest (Inngest webhook handler - must not consume body)
     * - /api/webhooks (External webhooks)
     * - ملفات الثابتة (_next/static, _next/image, favicon.ico)
     * - الصور (svg, png, jpg, jpeg, gif, webp)
     */
    "/((?!api/inngest|api/webhooks|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
