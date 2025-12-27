// lib/db/inngest-db.ts
/**
 * Database client specifically for Inngest background jobs
 * 
 * WHY THIS EXISTS:
 * - Inngest functions run as background jobs WITHOUT user authentication context
 * - Regular Supabase client SDK enforces RLS based on JWT auth.uid()
 * - Direct postgres connection uses 'postgres' superuser which BYPASSES RLS
 * 
 * THE TECHNICAL DETAILS:
 * - Connection string uses: postgresql://postgres.[project-ref]:password@...
 * - The 'postgres' user is a SUPERUSER with bypassrls privilege
 * - RLS policies (USING auth.uid()) don't apply to superuser connections
 * - This is exactly what we need for background sync jobs!
 * 
 * SECURITY:
 * - Only used by trusted server-side Inngest functions
 * - Never exposed to client-side code
 * - Business logic validates user ownership before writes
 */

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL!;

// Create postgres connection that bypasses RLS
// Using postgres superuser from Supabase connection string
const inngestClient = postgres(connectionString, {
  prepare: false, // Required for Supabase transaction pooling (port 6543)
  max: 10, // Lower pool size for background jobs
  idle_timeout: 30,
  connect_timeout: 10,
});

/**
 * Database client for Inngest functions
 * 
 * ⚠️ BYPASS RLS - This client connects as postgres superuser
 * 
 * When you connect to Supabase using DATABASE_URL:
 * postgresql://postgres.[project-ref]:[password]@...
 * 
 * The 'postgres' user is a SUPERUSER with bypassrls privilege,
 * so RLS policies don't apply to queries from this connection.
 * 
 * Usage:
 * ```typescript
 * import { inngestDb } from "@/lib/db/inngest-db";
 * 
 * // In Inngest function:
 * await inngestDb.insert(locations).values({
 *   accountId: "...",
 *   googleLocationId: "...",
 *   // ... RLS bypassed (postgres superuser)
 * });
 * ```
 */
export const inngestDb = drizzle(inngestClient, { schema });
