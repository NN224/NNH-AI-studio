export type TranslateFn = (
  key: string,
  values?: Record<string, unknown>,
) => string;

export function formatTimeAgo(
  date: Date,
  t: TranslateFn,
  locale?: string,
): string {
  if (
    date === null ||
    date === undefined ||
    typeof date !== "object" ||
    Number.isNaN(date.getTime())
  ) {
    return t("never");
  }

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();

  if (diffMs <= 0 || diffMs < 60_000) {
    return t("just_now");
  }

  const diffMins = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.floor(diffMs / 86_400_000);

  if (diffMins < 60) {
    return t("minutes_ago", { count: diffMins });
  }

  if (diffHours < 24) {
    return t("hours_ago", { count: diffHours });
  }

  if (diffDays < 30) {
    return t("days_ago", { count: diffDays });
  }

  // Fallback to localized date for older timestamps
  return formatDateLocalized(date, locale);
}

function formatDateLocalized(date: Date, locale?: string): string {
  return new Intl.DateTimeFormat(locale).format(date);
}
