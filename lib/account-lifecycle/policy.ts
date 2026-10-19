export const PAUSE_AFTER_INACTIVE_DAYS = 30;
export const DISCONNECT_AFTER_PAUSED_DAYS = 60;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type LifecycleAction = "none" | "pause" | "resume" | "disconnect";

export interface LifecycleInput {
  plan: "free" | "pro" | "agency";
  hasConnectedGoogle: boolean;
  lastSignInAt: Date | null;
  syncPausedAt: Date | null;
  now: Date;
}

export function decideLifecycleAction(input: LifecycleInput): LifecycleAction {
  const { plan, hasConnectedGoogle, lastSignInAt, syncPausedAt, now } = input;

  // (a) if plan is not 'free': return syncPausedAt ? 'resume' : 'none'
  if (plan !== "free") {
    return syncPausedAt ? "resume" : "none";
  }

  // (b) if !hasConnectedGoogle: return syncPausedAt ? 'resume' : 'none'
  if (!hasConnectedGoogle) {
    return syncPausedAt ? "resume" : "none";
  }

  // (c) if syncPausedAt and lastSignInAt and lastSignInAt > syncPausedAt: 'resume'
  if (syncPausedAt && lastSignInAt && lastSignInAt > syncPausedAt) {
    return "resume";
  }

  // (d) if syncPausedAt and now - syncPausedAt >= 60 days: 'disconnect'
  if (
    syncPausedAt &&
    now.getTime() - syncPausedAt.getTime() >=
      DISCONNECT_AFTER_PAUSED_DAYS * MS_PER_DAY
  ) {
    return "disconnect";
  }

  // (e) if syncPausedAt: 'none'
  if (syncPausedAt) {
    return "none";
  }

  // (f) if lastSignInAt is null or now - lastSignInAt >= 30 days: 'pause'
  if (
    lastSignInAt === null ||
    now.getTime() - lastSignInAt.getTime() >=
      PAUSE_AFTER_INACTIVE_DAYS * MS_PER_DAY
  ) {
    return "pause";
  }

  // (g) else 'none'
  return "none";
}

export function disconnectDate(syncPausedAt: Date): Date {
  return new Date(
    syncPausedAt.getTime() + DISCONNECT_AFTER_PAUSED_DAYS * MS_PER_DAY,
  );
}

export function isSyncPaused(
  syncPausedAt: Date | null,
  lastSignInAt: Date | null,
): boolean {
  if (!syncPausedAt) {
    return false;
  }
  return lastSignInAt === null || lastSignInAt <= syncPausedAt;
}
