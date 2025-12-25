import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

config({ path: '.env.local' });

const connectionString = process.env.DATABASE_URL!;

// Optimized for Supabase Nano plan (15 pool connections)
const client = postgres(connectionString, {
  prepare: false,
  max: 5, // Keep low to avoid exhausting Supabase pool
  idle_timeout: 10, // Close idle connections faster
  connect_timeout: 10,
  max_lifetime: 60 * 5, // 5 minutes max connection lifetime
});

export const db = drizzle(client, { schema });
