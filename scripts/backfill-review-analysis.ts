#!/usr/bin/env tsx
/**
 * One-time backfill: queue analysis for reviews with analyzed_at IS NULL.
 * Review sync now only dispatches app/review.batch_analyze for new reviews.
 * Run only after the AI provider keys are fixed.
 * Run: npx tsx scripts/backfill-review-analysis.ts [--location <uuid>] [--dry-run]
 */

import { config } from "dotenv";
config({ path: ".env.local" });

const CHUNK_SIZE = 200;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface CliOptions {
  locationId: string | null;
  dryRun: boolean;
}

interface LocationResult {
  locationId: string;
  pending: number;
  events: number;
}

function parseArgs(argv: string[]): CliOptions {
  const dryRun = argv.includes("--dry-run");
  const flagIndex = argv.indexOf("--location");
  if (flagIndex === -1) {
    return { locationId: null, dryRun };
  }

  const locationId = argv[flagIndex + 1];
  if (!locationId || !UUID_PATTERN.test(locationId)) {
    throw new Error("--location requires a valid UUID");
  }
  return { locationId, dryRun };
}

function chunk<T>(items: readonly T[], size: number): T[][] {
  const count = Math.ceil(items.length / size);
  return Array.from({ length: count }, (_, i) =>
    items.slice(i * size, (i + 1) * size),
  );
}

async function loadUnanalyzed(
  locationId: string | null,
): Promise<Map<string, string[]>> {
  // Imported after dotenv so the DB client sees the loaded env.
  const { db } = await import("@/lib/db");
  const { reviews } = await import("@/lib/db/schema");
  const { and, eq, isNull } = await import("drizzle-orm");

  const rows = await db
    .select({ id: reviews.id, locationId: reviews.locationId })
    .from(reviews)
    .where(
      locationId
        ? and(isNull(reviews.analyzedAt), eq(reviews.locationId, locationId))
        : isNull(reviews.analyzedAt),
    );

  return rows.reduce((groups, row) => {
    const existing = groups.get(row.locationId) ?? [];
    return new Map(groups).set(row.locationId, [...existing, row.id]);
  }, new Map<string, string[]>());
}

async function dispatchLocation(
  locationId: string,
  reviewIds: string[],
): Promise<number> {
  const { inngest } = await import("@/lib/inngest/client");
  const chunks = chunk(reviewIds, CHUNK_SIZE);

  for (const ids of chunks) {
    await inngest.send({
      name: "app/review.batch_analyze",
      data: { locationId, reviewIds: ids },
    });
  }
  return chunks.length;
}

function printSummary(results: LocationResult[], dryRun: boolean): void {
  console.log(dryRun ? "\nDry run, nothing sent:" : "\nSummary:");
  console.table(
    results.map((r) => ({
      location: r.locationId,
      pending: r.pending,
      events: dryRun ? "-" : r.events,
    })),
  );
  const total = results.reduce((sum, r) => sum + r.pending, 0);
  console.log(`Locations: ${results.length}, unanalyzed reviews: ${total}`);
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const groups = await loadUnanalyzed(options.locationId);

  if (groups.size === 0) {
    console.log("No unanalyzed reviews found.");
    return;
  }

  const results: LocationResult[] = [];
  for (const [locationId, reviewIds] of groups) {
    const events = options.dryRun
      ? 0
      : await dispatchLocation(locationId, reviewIds);
    results.push({ locationId, pending: reviewIds.length, events });
  }

  printSummary(results, options.dryRun);
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error("Backfill failed:", error);
    process.exit(1);
  });
