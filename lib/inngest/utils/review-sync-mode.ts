// lib/inngest/utils/review-sync-mode.ts
// Pure helpers behind the incremental/full review sync decision.
// Kept free of DB and Inngest imports so they can be unit-tested directly.

/** A full pass (all pages + stale cleanup) runs when the last one is older than this. */
export const FULL_SYNC_INTERVAL_MS = 20 * 60 * 60 * 1000;
export const LAST_FULL_SYNC_KEY = "lastFullReviewSyncAt";

export interface StoredReviewSnapshot {
  reply: string | null;
  isReplied: boolean | null;
  comment: string | null;
  starRating: number;
}

export interface IncomingReviewSnapshot {
  reply: string | null;
  isReplied: boolean;
  comment: string | null;
  starRating: number;
}

/** True when the fields we keep in sync differ from the stored row. */
export function hasReviewChanged(
  existing: StoredReviewSnapshot,
  incoming: IncomingReviewSnapshot,
): boolean {
  return (
    (existing.reply ?? null) !== incoming.reply ||
    Boolean(existing.isReplied) !== incoming.isReplied ||
    (existing.comment ?? null) !== incoming.comment ||
    existing.starRating !== incoming.starRating
  );
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function toMetadataRecord(metadata: unknown): Record<string, unknown> {
  return isRecord(metadata) ? metadata : {};
}

/** Reads the last full review sync time stored in locations.metadata. */
export function readLastFullSync(metadata: unknown): Date | null {
  const value = toMetadataRecord(metadata)[LAST_FULL_SYNC_KEY];
  if (typeof value !== "string" || value === "") {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function isFullSyncDue(
  requested: boolean,
  lastFullSync: Date | null,
  now: number,
): boolean {
  return (
    requested ||
    lastFullSync === null ||
    now - lastFullSync.getTime() > FULL_SYNC_INTERVAL_MS
  );
}
