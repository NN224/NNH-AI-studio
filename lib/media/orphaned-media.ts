export interface LocalMediaItem {
  googleMediaId: string;
  createdAt: Date;
}

export interface FindOrphanedMediaIdsParams {
  local: LocalMediaItem[];
  googleIds: string[];
  complete: boolean;
  now: Date;
}

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

/**
 * Returns local googleMediaIds that no longer exist in Google.
 *
 * Safety rules:
 * - If `complete` is false (truncated pagination or fetch error), returns [] to avoid mass deletion.
 * - If Google returned zero IDs while local has > 3 rows, returns [] to protect against API glitches.
 * - Skips rows created within the last 2 hours to allow for eventual consistency after photo upload.
 */
export function findOrphanedMediaIds({
  local,
  googleIds,
  complete,
  now,
}: FindOrphanedMediaIdsParams): string[] {
  if (!complete) {
    return [];
  }

  if (googleIds.length === 0 && local.length > 3) {
    return [];
  }

  const googleIdSet = new Set(googleIds);
  const nowMs = now.getTime();

  const orphaned: string[] = [];
  for (const item of local) {
    const itemCreatedMs =
      item.createdAt instanceof Date
        ? item.createdAt.getTime()
        : new Date(item.createdAt).getTime();

    if (nowMs - itemCreatedMs < TWO_HOURS_MS) {
      continue;
    }

    if (!googleIdSet.has(item.googleMediaId)) {
      orphaned.push(item.googleMediaId);
    }
  }

  return orphaned;
}
