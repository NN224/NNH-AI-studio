import { logger } from "@/lib/utils/logger";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured =
  typeof supabaseUrl === "string" &&
  supabaseUrl.length > 0 &&
  typeof supabaseAnonKey === "string" &&
  supabaseAnonKey.length > 0;

/**
 * Custom error for Supabase configuration issues
 */
export class SupabaseConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SupabaseConfigError";
  }
}

/**
 * Create a Supabase browser client.
 *
 * @throws {SupabaseConfigError} If Supabase environment variables are not configured
 * @returns {SupabaseClient} The Supabase client instance
 */
export function createClient(): SupabaseClient {
  if (!isSupabaseConfigured) {
    const error = new SupabaseConfigError(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY"
    );
    logger.error(
      "Supabase environment variables are not configured on the client",
      error,
    );
    throw error;
  }

  // Let @supabase/ssr handle cookie management automatically in the browser
  // Realtime channels are enabled for sync progress updates
  const client = createBrowserClient(
    supabaseUrl as string,
    supabaseAnonKey as string,
  );

  return client;
}

/**
 * Safely create a Supabase client, returning null if not configured.
 * Use this when you want to handle missing configuration gracefully.
 *
 * @returns {SupabaseClient | null} The Supabase client or null if not configured
 */
export function createClientSafe(): SupabaseClient | null {
  if (!isSupabaseConfigured) {
    logger.warn("Supabase not configured, returning null client");
    return null;
  }

  return createBrowserClient(
    supabaseUrl as string,
    supabaseAnonKey as string,
  );
}
