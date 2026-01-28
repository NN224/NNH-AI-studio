import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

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

/**
 * Create Supabase client with Service Role key (bypasses RLS)
 * Use this for admin operations that require bypassing Row Level Security policies
 *
 * Note: Service Role client uses @supabase/supabase-js directly (no cookies needed)
 *
 * @throws {Error} If SUPABASE_SERVICE_ROLE_KEY is not defined in environment variables
 */
export function createServiceRoleClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not defined in environment variables. " +
        "Please add it to your .env.local file.",
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL is not defined in environment variables.",
    );
  }

  // Use createClient from @supabase/supabase-js for Service Role
  // (no cookies needed, direct API access with full permissions)
  return createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
