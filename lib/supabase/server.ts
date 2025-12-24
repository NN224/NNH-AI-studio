import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Validate required environment variables
function getRequiredEnvVar(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. ` +
        `Please add it to your .env.local file or Vercel environment variables.`,
    );
  }
  return value;
}

export function createClient() {
  const cookieStore = cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // يتم تجاهل الخطأ إذا تم الاستدعاء من Server Component
            // لأنه لا يمكن تعديل الكوكيز هناك، وهذا طبيعي
          }
        },
      },
    },
  );
}
