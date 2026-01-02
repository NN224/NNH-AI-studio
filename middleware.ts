import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  // تحديث الجلسة وتجديد التوكن إذا لزم الأمر
  return await updateSession(request)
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
    '/((?!api/inngest|api/webhooks|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
