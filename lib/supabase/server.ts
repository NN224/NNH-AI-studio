import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { ConfigurationError } from "@/lib/errors";

export async function createClient(): Promise<SupabaseClient> {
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
 * @returns {ReturnType<typeof createSupabaseClient>} Supabase client with service role privileges
 * @throws {ConfigurationError} If required environment variables are not defined
 * @example
 * ```ts
 * const supabase = createServiceRoleClient();
 * // Bypass RLS to perform admin operations
 * const { data } = await supabase.from('users').select('*');
 * ```
 */
export function createServiceRoleClient(): ReturnType<
  typeof createSupabaseClient
> {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (
    serviceRoleKey === undefined ||
    serviceRoleKey === null ||
    serviceRoleKey === ""
  ) {
    throw new ConfigurationError(
      "SUPABASE_SERVICE_ROLE_KEY is not defined in environment variables. " +
        "Please add it to your .env.local file.",
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabaseUrl === undefined || supabaseUrl === null || supabaseUrl === "") {
    throw new ConfigurationError(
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
