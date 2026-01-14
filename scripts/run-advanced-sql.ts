/**
 * Run Advanced SQL Features Script
 *
 * This script executes the db-advanced.sql file which contains:
 * - HNSW Vector Indexes
 * - Full-Text Search columns
 * - Hybrid Search functions
 * - Duplicate Detection functions
 * - Auto-Embedding triggers
 *
 * Usage: pnpm db:advanced
 */

import { config } from "dotenv";
import { readFileSync } from "fs";
import { join } from "path";
import pg from "pg";

// Load environment variables from .env files
config({ path: ".env.local" });
config({ path: ".env" });

const { Client } = pg;

async function runAdvancedSQL() {
  console.log("🚀 Starting Advanced SQL Features Installation...\n");

  // Load environment variables
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    console.error("❌ DATABASE_URL environment variable is not set");
    console.log("\nPlease set DATABASE_URL in your .env file or environment");
    console.log("Example: DATABASE_URL=postgresql://user:pass@host:port/db");
    process.exit(1);
  }

  // Read SQL file
  const sqlPath = join(process.cwd(), "scripts", "db-advanced.sql");
  let sqlContent: string;

  try {
    sqlContent = readFileSync(sqlPath, "utf-8");
    console.log("✅ SQL file loaded successfully");
  } catch {
    console.error(`❌ Could not read SQL file at: ${sqlPath}`);
    process.exit(1);
  }

  // Connect to database
  const client = new Client({ connectionString: databaseUrl });

  try {
    console.log("📡 Connecting to database...");
    await client.connect();
    console.log("✅ Connected to database\n");

    // Execute SQL
    console.log("⚙️  Executing advanced SQL features...");
    console.log("   This may take a moment...\n");

    await client.query(sqlContent);

    console.log("✅ Advanced SQL features installed successfully!\n");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("What's installed:");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("✅ HNSW Indexes - Fast vector search (10x-100x speedup)");
    console.log("✅ Full-Text Search - Keyword search on reviews & KB");
    console.log("✅ Hybrid Search - Combined keyword + semantic search");
    console.log("✅ Duplicate Detection - Find similar content");
    console.log("✅ Auto-Staleness Triggers - Auto-invalidate embeddings");
    console.log("✅ Stats View - pending_embeddings_stats");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
  } catch (error) {
    console.error("❌ Error executing SQL:");
    if (error instanceof Error) {
      console.error(error.message);

      // Provide helpful hints for common errors
      if (error.message.includes("permission denied")) {
        console.log(
          "\n💡 Hint: Your database user may not have sufficient permissions",
        );
      } else if (error.message.includes("does not exist")) {
        console.log(
          "\n💡 Hint: Make sure you've run the Drizzle migrations first:",
        );
        console.log("   npx drizzle-kit generate && npx drizzle-kit push");
      }
    }
    process.exit(1);
  } finally {
    await client.end();
    console.log("📡 Database connection closed");
  }
}

runAdvancedSQL();
