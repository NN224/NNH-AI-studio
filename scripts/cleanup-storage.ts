#!/usr/bin/env tsx
/**
 * Delete Supabase Storage objects that no database row references.
 * Dry run (default):   npx tsx scripts/cleanup-storage.ts
 * Delete for real:     npx tsx scripts/cleanup-storage.ts --apply
 * One bucket only:     npx tsx scripts/cleanup-storage.ts --bucket post-media [--apply]
 * Never deletes referenced paths or {uuid}/logo.* and {uuid}/cover.* files.
 * Needs NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and DATABASE_URL in .env.local.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { db } from "@/lib/db";
import { locations, media, profiles, suggestedPosts } from "@/lib/db/schema";
import { logError } from "@/lib/logger";

config({ path: ".env.local" });

const BUCKETS = ["location-media", "post-media", "avatars"] as const;
type BucketName = (typeof BUCKETS)[number];

const PAGE_SIZE = 1000;
const DELETE_CHUNK_SIZE = 100;
const EXAMPLE_LIMIT = 30;
const PUBLIC_MARKER = "/storage/v1/object/public/";
// The hourly sync rewrites {locationId}/logo.* and cover.*, so deleting them only causes churn.
const PROTECTED_PATH =
  /(^|\/)[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/(logo|cover)\.[^/]+$/i;

type Status =
  | "referenced"
  | "orphan"
  | "duplicate"
  | "kept-newest"
  | "skipped-protected";

interface StoredObject {
  readonly bucket: BucketName;
  readonly path: string;
  readonly size: number;
  readonly updatedAt: string;
}

interface ClassifiedObject extends StoredObject {
  readonly status: Status;
}

interface CliOptions {
  readonly apply: boolean;
  readonly buckets: readonly BucketName[];
}

function fail(message: string): never {
  logError(`❌ ${message}`);
  process.exit(1);
}

function parseArgs(argv: readonly string[]): CliOptions {
  const apply = argv.includes("--apply");
  const bucketIndex = argv.indexOf("--bucket");
  if (bucketIndex === -1) return { apply, buckets: BUCKETS };

  const requested = argv[bucketIndex + 1];
  const match = BUCKETS.find((b) => b === requested);
  if (match === undefined) {
    fail(`--bucket must be one of: ${BUCKETS.join(", ")}`);
  }
  return { apply, buckets: [match] };
}

function createStorageClient(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const missing = [
    supabaseUrl ? null : "NEXT_PUBLIC_SUPABASE_URL",
    serviceRoleKey ? null : "SUPABASE_SERVICE_ROLE_KEY",
    process.env.DATABASE_URL ? null : "DATABASE_URL",
  ].filter((name): name is string => name !== null);

  if (missing.length > 0 || !supabaseUrl || !serviceRoleKey) {
    fail(`Missing environment variables: ${missing.join(", ")}`);
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/** "https://x.supabase.co/storage/v1/object/public/avatars/a/b.png?t=1" -> "avatars/a/b.png" */
function toStorageKey(url: string): string | null {
  const markerIndex = url.indexOf(PUBLIC_MARKER);
  if (markerIndex === -1) return null;

  const rest = url.slice(markerIndex + PUBLIC_MARKER.length).split(/[?#]/)[0];
  const slash = rest.indexOf("/");
  if (slash <= 0 || slash === rest.length - 1) return null;

  try {
    return decodeURIComponent(rest);
  } catch {
    return rest;
  }
}

async function loadReferencedKeys(): Promise<ReadonlySet<string>> {
  const [mediaRows, locationRows, profileRows, postRows] = await Promise.all([
    db.select({ url: media.supabaseUrl }).from(media),
    db
      .select({
        logo: locations.supabaseLogoUrl,
        cover: locations.supabaseCoverUrl,
      })
      .from(locations),
    db.select({ url: profiles.avatarUrl }).from(profiles),
    db.select({ url: suggestedPosts.imageUrl }).from(suggestedPosts),
  ]);

  const urls = [
    ...mediaRows.map((r) => r.url),
    ...locationRows.flatMap((r) => [r.logo, r.cover]),
    ...profileRows.map((r) => r.url),
    ...postRows.map((r) => r.url),
  ];

  const keys = urls
    .filter((u): u is string => typeof u === "string" && u !== "")
    .map(toStorageKey)
    .filter((k): k is string => k !== null);

  return new Set(keys);
}

async function listFolder(
  client: SupabaseClient,
  bucket: BucketName,
  prefix: string,
  offset = 0,
): Promise<readonly StoredObject[]> {
  const { data, error } = await client.storage
    .from(bucket)
    .list(prefix, {
      limit: PAGE_SIZE,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
  if (error) fail(`Listing ${bucket}/${prefix} failed: ${error.message}`);

  const entries = data ?? [];
  // Sequential on purpose: hundreds of parallel list() calls trip Storage rate limits.
  const found: StoredObject[][] = [];
  for (const entry of entries) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    // Folders come back with a null id and no metadata.
    if (entry.id === null) {
      found.push([...(await listFolder(client, bucket, path))]);
      continue;
    }
    const size = Number(entry.metadata?.size ?? 0);
    const updatedAt = entry.updated_at ?? entry.created_at ?? "";
    found.push([{ bucket, path, size, updatedAt }]);
  }

  const nextPage =
    entries.length === PAGE_SIZE
      ? await listFolder(client, bucket, prefix, offset + PAGE_SIZE)
      : [];
  return [...found.flat(), ...nextPage];
}

function extensionOf(path: string): string {
  const name = path.slice(path.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}

/** Among unreferenced objects with the same size and extension, all but the newest are duplicates. */
function markDuplicates(
  objects: readonly ClassifiedObject[],
): readonly ClassifiedObject[] {
  const groups = objects
    .filter((o) => o.status === "orphan")
    .reduce<ReadonlyMap<string, readonly ClassifiedObject[]>>((acc, o) => {
      const key = `${o.size}:${extensionOf(o.path)}`;
      return new Map(acc).set(key, [...(acc.get(key) ?? []), o]);
    }, new Map());

  const overrides = new Map<string, Status>(
    [...groups.values()]
      .filter((group) => group.length > 1)
      .flatMap((group) => {
        const sorted = [...group].sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt),
        );
        return sorted.map((o, i): [string, Status] => [
          o.path,
          i === 0 ? "kept-newest" : "duplicate",
        ]);
      }),
  );

  return objects.map((o) => {
    const status = overrides.get(o.path);
    return status === undefined ? o : { ...o, status };
  });
}

function classify(
  bucket: BucketName,
  objects: readonly StoredObject[],
  referenced: ReadonlySet<string>,
): readonly ClassifiedObject[] {
  const base = objects.map((o): ClassifiedObject => {
    if (referenced.has(`${o.bucket}/${o.path}`)) {
      return { ...o, status: "referenced" };
    }
    if (PROTECTED_PATH.test(o.path)) {
      return { ...o, status: "skipped-protected" };
    }
    return { ...o, status: "orphan" };
  });

  return bucket === "post-media" ? markDuplicates(base) : base;
}

function isDeletable(o: ClassifiedObject): boolean {
  return o.status === "orphan" || o.status === "duplicate";
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

function printReport(
  bucket: BucketName,
  objects: readonly ClassifiedObject[],
): void {
  const count = (s: Status): number =>
    objects.filter((o) => o.status === s).length;
  const deletable = objects.filter(isDeletable);
  const bytes = deletable.reduce((sum, o) => sum + o.size, 0);

  console.log(`\n📦 ${bucket}`);
  console.table({
    total: objects.length,
    referenced: count("referenced"),
    orphan: count("orphan"),
    duplicate: count("duplicate"),
    "kept-newest": count("kept-newest"),
    "skipped-protected": count("skipped-protected"),
    "to delete": deletable.length,
    "bytes to free": formatBytes(bytes),
  });

  deletable.slice(0, EXAMPLE_LIMIT).forEach((o) => {
    console.log(
      `   ${o.status.padEnd(9)} ${formatBytes(o.size).padStart(9)}  ${o.path}`,
    );
  });
  if (deletable.length > EXAMPLE_LIMIT) {
    console.log(`   … and ${deletable.length - EXAMPLE_LIMIT} more`);
  }
}

function chunk<T>(
  items: readonly T[],
  size: number,
): readonly (readonly T[])[] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, i * size + size),
  );
}

async function deleteObjects(
  client: SupabaseClient,
  bucket: BucketName,
  objects: readonly ClassifiedObject[],
  referenced: ReadonlySet<string>,
): Promise<number> {
  // Re-check right before deleting: a referenced path must never reach remove().
  const paths = objects
    .filter(isDeletable)
    .map((o) => o.path)
    .filter(
      (p) => !referenced.has(`${bucket}/${p}`) && !PROTECTED_PATH.test(p),
    );
  const chunks = chunk(paths, DELETE_CHUNK_SIZE);

  for (const [index, batch] of chunks.entries()) {
    const { error } = await client.storage.from(bucket).remove([...batch]);
    if (error) {
      fail(
        `Deleting chunk ${index + 1}/${chunks.length} in ${bucket} failed: ${error.message}`,
      );
    }
    console.log(
      `   🗑️  ${bucket}: chunk ${index + 1}/${chunks.length} (${batch.length} files)`,
    );
  }
  return paths.length;
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const client = createStorageClient();

  console.log(
    options.apply
      ? "⚠️  APPLY mode: files will be deleted"
      : "🔍 DRY RUN: nothing will be deleted",
  );

  const referenced = await loadReferencedKeys();
  console.log(`🔗 ${referenced.size} storage paths referenced by the database`);
  if (options.apply && referenced.size === 0) {
    fail("No references found in the database; refusing to delete everything.");
  }

  const results: {
    bucket: BucketName;
    objects: readonly ClassifiedObject[];
  }[] = [];
  for (const bucket of options.buckets) {
    const objects = classify(
      bucket,
      await listFolder(client, bucket, ""),
      referenced,
    );
    printReport(bucket, objects);
    results.push({ bucket, objects });
  }

  if (!options.apply) {
    console.log("\nℹ️  Dry run finished. Re-run with --apply to delete.");
    return;
  }

  const deleted: string[] = [];
  for (const { bucket, objects } of results) {
    const n = await deleteObjects(client, bucket, objects, referenced);
    deleted.push(`${bucket}: ${n} deleted`);
  }

  console.log("\n✅ Summary");
  deleted.forEach((line) => console.log(`   ${line}`));
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    fail(error instanceof Error ? error.message : String(error));
  });
