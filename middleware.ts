import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest): Promise<NextResponse> {
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * تطبيق الميدل وير على كل المسارات ما عدا:
     * - /api/inngest (Inngest webhook handler - must not consume body)
     * - /api/webhooks (External webhooks)
     * - /monitoring (Sentry tunnel route - must bypass to avoid infinite loops)
     * - ملفات الثابتة (_next/static, _next/image, favicon.ico)
     * - الصور والملفات النصية (svg, png, jpg, jpeg, gif, webp, txt) — يشمل مفتاح IndexNow وrobots.txt
     */
    "/((?!api/inngest|api/webhooks|monitoring|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|txt)$).*)",
  ],
};
