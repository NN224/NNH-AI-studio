export interface MergeSyncedReplyInput {
  googleReply?: string | null;
  localReply?: string | null;
  localIsReplied?: boolean | null;
  localUpdatedAt?: Date | string | null;
  now?: Date;
}

export interface MergedSyncedReply {
  reply: string | null;
  isReplied: boolean;
}

export const GOOGLE_REPLY_PROPAGATION_GRACE_MS = 15 * 60 * 1000;

/**
 * Merges Google's reply state with the local review reply state.
 *
 * Rules:
 * 1. If Google has a reply -> Google is source of truth: { reply: googleReply, isReplied: true }
 * 2. Else if local row is not replied -> preserve local draft text: { reply: localReply, isReplied: false }
 * 3. Else (local says replied, Google has none) -> keep local reply and isReplied: true only if
 *    localUpdatedAt is within the 15-minute grace window (Google propagation delay after posting).
 *    Otherwise, treat as deleted on Google: { reply: null, isReplied: false }.
 */
export function mergeSyncedReply({
  googleReply,
  localReply,
  localIsReplied,
  localUpdatedAt,
  now,
}: MergeSyncedReplyInput): MergedSyncedReply {
  // 1. Google has a reply
  if (
    googleReply !== null &&
    googleReply !== undefined &&
    googleReply.trim() !== ""
  ) {
    return {
      reply: googleReply,
      isReplied: true,
    };
  }

  // 2. Local row is not marked as replied (draft awaiting approval or unreplied)
  if (!localIsReplied) {
    return {
      reply: localReply ?? null,
      isReplied: false,
    };
  }

  // 3. Local says replied, but Google has no reply
  if (localUpdatedAt !== null && localUpdatedAt !== undefined) {
    const currentTime = (now ?? new Date()).getTime();
    const updatedTime =
      localUpdatedAt instanceof Date
        ? localUpdatedAt.getTime()
        : new Date(localUpdatedAt).getTime();

    if (!Number.isNaN(updatedTime)) {
      const elapsedMs = currentTime - updatedTime;
      // Within 15 minutes (with 1-minute skew tolerance)
      if (
        elapsedMs >= -60_000 &&
        elapsedMs <= GOOGLE_REPLY_PROPAGATION_GRACE_MS
      ) {
        return {
          reply: localReply ?? null,
          isReplied: true,
        };
      }
    }
  }

  // Outside grace window or no localUpdatedAt: reply was deleted on Google
  return {
    reply: null,
    isReplied: false,
  };
}
