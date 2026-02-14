import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest): Promise<NextResponse> {
  // Get the response from session update with pathname in request headers
  const response = await updateSession(request);

  // Set pathname header on response - Next.js will forward this to Server Components
  if (response !== null && response !== undefined) {
    response.headers.set("x-pathname", request.nextUrl.pathname);
    response.headers.set("x-url", request.nextUrl.href);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * تطبيق الميدل وير على كل المسارات ما عدا:
     * - /api/inngest (Inngest webhook handler - must not consume body)
     * - /api/webhooks (External webhooks)
     * - /monitoring (Sentry tunnel route - must bypass to avoid infinite loops)
     * - ملفات الثابتة (_next/static, _next/image, favicon.ico)
     * - الصور (svg, png, jpg, jpeg, gif, webp)
     */
    "/((?!api/inngest|api/webhooks|monitoring|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
