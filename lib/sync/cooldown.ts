// Manual "Refresh from Google" cooldown, per plan.

interface SyncCooldownDecision {
  allowed: boolean;
  remainingMinutes: number;
  cooldownMinutes: number;
}

export const FREE_PLAN_COOLDOWN_MINUTES = 6 * 60; // 360 minutes (6 hours)
export const PAID_PLAN_COOLDOWN_MINUTES = 10; // 10 minutes

/**
 * Pure function to decide if a location sync is allowed based on lastSyncAt and plan tier.
 * Free plan: once every 6 hours (360 minutes).
 * Paid plans: once every 10 minutes.
 */
export function checkSyncCooldown(
  lastSyncAt: Date | string | null | undefined,
  planOrIsPaid: string | boolean,
  now: Date = new Date(),
): SyncCooldownDecision {
  if (!lastSyncAt) {
    return { allowed: true, remainingMinutes: 0, cooldownMinutes: 0 };
  }

  const isPaid =
    typeof planOrIsPaid === "boolean" ? planOrIsPaid : planOrIsPaid !== "free";

  const cooldownMinutes = isPaid
    ? PAID_PLAN_COOLDOWN_MINUTES
    : FREE_PLAN_COOLDOWN_MINUTES;

  const lastSyncTime =
    lastSyncAt instanceof Date
      ? lastSyncAt.getTime()
      : new Date(lastSyncAt).getTime();

  if (Number.isNaN(lastSyncTime)) {
    return { allowed: true, remainingMinutes: 0, cooldownMinutes };
  }

  const elapsedMs = now.getTime() - lastSyncTime;
  const cooldownMs = cooldownMinutes * 60 * 1000;

  if (elapsedMs < cooldownMs) {
    const remainingMs = cooldownMs - elapsedMs;
    const remainingMinutes = Math.ceil(remainingMs / (60 * 1000));
    return {
      allowed: false,
      remainingMinutes,
      cooldownMinutes,
    };
  }

  return {
    allowed: true,
    remainingMinutes: 0,
    cooldownMinutes,
  };
}

interface AccountSyncState {
  status: string;
  lastLocationsSyncAt: Date | null;
}

/**
 * A connected Google account whose locations were never fetched must not be
 * held back by the cooldown: its first sync is not a repeat.
 */
export function hasNeverSyncedAccount(
  accounts: readonly AccountSyncState[],
): boolean {
  return accounts.some(
    (a) => a.status === "connected" && a.lastLocationsSyncAt === null,
  );
}

export function formatCooldownWait(remainingMinutes: number): string {
  if (remainingMinutes < 60) {
    return `Please wait ${remainingMinutes} minute${remainingMinutes === 1 ? "" : "s"} before syncing again.`;
  }

  const h = Math.floor(remainingMinutes / 60);
  const m = remainingMinutes % 60;
  return `You can sync again in ${h} h${m > 0 ? ` ${m} min` : ""}. The free plan syncs every 6 hours, paid plans every 10 minutes.`;
}
