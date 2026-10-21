#!/usr/bin/env bun
/**
 * Backfill script to encrypt existing Google OAuth tokens at rest.
 *
 * Usage:
 *   bun scripts/encrypt-google-tokens.ts               # Dry-run (default)
 *   bun scripts/encrypt-google-tokens.ts --apply       # Actually encrypt & update
 *   bun scripts/encrypt-google-tokens.ts --account-id <uuid>
 *   bun scripts/encrypt-google-tokens.ts --limit 50
 */

import { config } from "dotenv";
config({ path: ".env.local" });
config({ path: ".env" });

import postgres from "postgres";
import {
  encryptToken,
  decryptToken,
  isEncryptedToken,
  GOOGLE_TOKEN_ENCRYPTION_KEY_ENV,
} from "../lib/crypto/token-cipher";

interface CliOptions {
  dryRun: boolean;
  accountId: string | null;
  limit: number | null;
}

interface GoogleAccountRow {
  id: string;
  google_email: string;
  access_token: string;
  refresh_token: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseArgs(argv: string[]): CliOptions {
  const args = argv.slice(2);
  let dryRun = true;
  let accountId: string | null = null;
  let limit: number | null = null;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === "--apply") {
      dryRun = false;
    } else if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg === "--account-id") {
      const next = args[++i];
      if (!next || !UUID_REGEX.test(next)) {
        throw new Error("Flag --account-id requires a valid UUID");
      }
      accountId = next;
    } else if (arg.startsWith("--account-id=")) {
      const value = arg.slice("--account-id=".length);
      if (!UUID_REGEX.test(value)) {
        throw new Error("Flag --account-id requires a valid UUID");
      }
      accountId = value;
    } else if (arg === "--limit") {
      const next = args[++i];
      const parsed = parseInt(next ?? "", 10);
      if (Number.isNaN(parsed) || parsed <= 0) {
        throw new Error("Flag --limit requires a positive integer");
      }
      limit = parsed;
    } else if (arg.startsWith("--limit=")) {
      const value = arg.slice("--limit=".length);
      const parsed = parseInt(value, 10);
      if (Number.isNaN(parsed) || parsed <= 0) {
        throw new Error("Flag --limit requires a positive integer");
      }
      limit = parsed;
    } else if (arg === "--help" || arg === "-h") {
      console.log(`
Usage:
  bun scripts/encrypt-google-tokens.ts [options]

Options:
  --dry-run               Simulate encryption without writing to database (default)
  --apply                 Execute updates in database (requires valid key)
  --account-id <uuid>     Only process the specified Google account ID
  --limit <number>        Maximum number of accounts to process
  --help, -h              Show this help message
      `);
      process.exit(0);
    }
  }

  return { dryRun, accountId, limit };
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv);
  const { dryRun, accountId, limit } = options;

  console.log("=== Google OAuth Token Encryption ===");
  console.log(`Mode: ${dryRun ? "DRY RUN (no database changes)" : "APPLY (live database updates)"}`);
  if (accountId) console.log(`Target account: ${accountId}`);
  if (limit) console.log(`Batch limit: ${limit}`);

  // Refuse to run with --apply if encryption key is missing or invalid
  const rawKey = process.env[GOOGLE_TOKEN_ENCRYPTION_KEY_ENV];
  if (!rawKey || rawKey.trim() === "") {
    if (!dryRun) {
      console.error(
        `Error: ${GOOGLE_TOKEN_ENCRYPTION_KEY_ENV} is not set. Refusing to run with --apply.`,
      );
      process.exit(1);
    }
    console.warn(
      `Warning: ${GOOGLE_TOKEN_ENCRYPTION_KEY_ENV} is not set. In dry-run mode, encryption cannot be verified.`,
    );
  } else {
    // Validate key by round-tripping a sample
    try {
      const testVal = "test-key-validation-sample";
      const enc = encryptToken(testVal);
      if (!isEncryptedToken(enc) || decryptToken(enc) !== testVal) {
        throw new Error("Round-trip validation failed");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!dryRun) {
        console.error(
          `Error: ${GOOGLE_TOKEN_ENCRYPTION_KEY_ENV} is invalid: ${msg}. Refusing to run with --apply.`,
        );
        process.exit(1);
      }
      console.warn(
        `Warning: ${GOOGLE_TOKEN_ENCRYPTION_KEY_ENV} is invalid: ${msg}.`,
      );
    }
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("Error: DATABASE_URL is not set.");
    process.exit(1);
  }

  const sql = postgres(databaseUrl, {
    max: 1,
    idle_timeout: 30,
    connect_timeout: 10,
  });

  let scannedCount = 0;
  let updatedAccounts = 0;
  let accessTokensEncrypted = 0;
  let refreshTokensEncrypted = 0;
  let errorCount = 0;

  try {
    // Select rows with unencrypted tokens
    const rows = await sql<GoogleAccountRow[]>`
      SELECT id, google_email, access_token, refresh_token
      FROM google_accounts
      WHERE (
        (access_token != '' AND access_token NOT LIKE 'enc:v1:%')
        OR
        (refresh_token != '' AND refresh_token NOT LIKE 'enc:v1:%')
      )
      ${accountId ? sql`AND id = ${accountId}` : sql``}
      ORDER BY created_at ASC
      ${limit ? sql`LIMIT ${limit}` : sql``}
    `;

    scannedCount = rows.length;
    console.log(`Found ${scannedCount} account(s) needing token encryption.\n`);

    for (const row of rows) {
      let needsUpdate = false;
      let newAccessToken = row.access_token;
      let newRefreshToken = row.refresh_token;

      try {
        // Handle access token
        if (row.access_token !== "" && !isEncryptedToken(row.access_token)) {
          newAccessToken = encryptToken(row.access_token);
          // Verify by decrypting before write
          const verified = decryptToken(newAccessToken);
          if (verified !== row.access_token) {
            throw new Error(
              `Decryption verification mismatch for access_token on account ${row.id}`,
            );
          }
          accessTokensEncrypted++;
          needsUpdate = true;
        }

        // Handle refresh token
        if (row.refresh_token !== "" && !isEncryptedToken(row.refresh_token)) {
          newRefreshToken = encryptToken(row.refresh_token);
          // Verify by decrypting before write
          const verified = decryptToken(newRefreshToken);
          if (verified !== row.refresh_token) {
            throw new Error(
              `Decryption verification mismatch for refresh_token on account ${row.id}`,
            );
          }
          refreshTokensEncrypted++;
          needsUpdate = true;
        }

        if (needsUpdate) {
          if (!dryRun) {
            // Update each row in its own statement
            await sql`
              UPDATE google_accounts
              SET access_token = ${newAccessToken},
                  refresh_token = ${newRefreshToken},
                  updated_at = NOW()
              WHERE id = ${row.id}
            `;
          }
          updatedAccounts++;
          console.log(`  [OK] Account ${row.id} (${row.google_email}): encrypted`);
        }
      } catch (err) {
        errorCount++;
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`  [ERROR] Account ${row.id} (${row.google_email}): ${msg}`);
      }
    }

    console.log("\n================ Summary ================");
    console.log(`Mode:                         ${dryRun ? "DRY RUN" : "APPLIED"}`);
    console.log(`Unencrypted accounts found:   ${scannedCount}`);
    console.log(`Accounts updated:             ${updatedAccounts}`);
    console.log(`Access tokens encrypted:      ${accessTokensEncrypted}`);
    console.log(`Refresh tokens encrypted:     ${refreshTokensEncrypted}`);
    console.log(`Errors encountered:           ${errorCount}`);
    console.log("=========================================");
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error("Unhandled error in token encryption script:", err);
  process.exit(1);
});
