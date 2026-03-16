type GoogleAccountStatus =
  | "connected"
  | "expired"
  | "disconnected"
  | null
  | undefined;

interface GoogleAccountLike {
  status?: GoogleAccountStatus;
  updatedAt?: Date | string | null;
}

const STATUS_PRIORITY: Record<
  Exclude<GoogleAccountStatus, null | undefined>,
  number
> = {
  connected: 0,
  expired: 1,
  disconnected: 2,
};

function getStatusPriority(status: GoogleAccountStatus): number {
  if (status === null || status === undefined) {
    return Number.MAX_SAFE_INTEGER;
  }

  return STATUS_PRIORITY[status] ?? Number.MAX_SAFE_INTEGER;
}

function getUpdatedAtTimestamp(
  value: Date | string | null | undefined,
): number {
  if (value instanceof Date) {
    return value.getTime();
  }

  if (typeof value === "string") {
    const timestamp = new Date(value).getTime();
    return Number.isNaN(timestamp) ? 0 : timestamp;
  }

  return 0;
}

export function selectPreferredGoogleAccount<T extends GoogleAccountLike>(
  accounts: readonly T[] | null | undefined,
): T | null {
  if (accounts === null || accounts === undefined || accounts.length === 0) {
    return null;
  }

  const sortedAccounts = [...accounts].sort((left, right) => {
    const statusDifference =
      getStatusPriority(left.status) - getStatusPriority(right.status);

    if (statusDifference !== 0) {
      return statusDifference;
    }

    return (
      getUpdatedAtTimestamp(right.updatedAt) -
      getUpdatedAtTimestamp(left.updatedAt)
    );
  });

  return sortedAccounts[0] ?? null;
}

export function hasConnectedGoogleAccount(
  accounts: readonly GoogleAccountLike[] | null | undefined,
): boolean {
  return Boolean(
    accounts?.some((account) => account.status === "connected") ?? false,
  );
}

export function hasExpiredGoogleAccount(
  accounts: readonly GoogleAccountLike[] | null | undefined,
): boolean {
  return Boolean(accounts?.some((account) => account.status === "expired"));
}
