const DATETIME_LOCAL_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

type DateTimeParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

function parseDateTimeLocal(value: string): DateTimeParts | null {
  const match = DATETIME_LOCAL_PATTERN.exec(value.trim());
  if (!match) {
    return null;
  }

  const [, year, month, day, hour, minute] = match;
  const parts = {
    year: Number(year),
    month: Number(month),
    day: Number(day),
    hour: Number(hour),
    minute: Number(minute),
  };

  const utcDate = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute),
  );

  if (
    Number.isNaN(utcDate.getTime()) ||
    utcDate.getUTCFullYear() !== parts.year ||
    utcDate.getUTCMonth() !== parts.month - 1 ||
    utcDate.getUTCDate() !== parts.day ||
    utcDate.getUTCHours() !== parts.hour ||
    utcDate.getUTCMinutes() !== parts.minute
  ) {
    return null;
  }

  return parts;
}

function getTimeZoneOffsetMs(date: Date, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const partValues = Object.fromEntries(
    formatter
      .formatToParts(date)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );

  const zonedTimestamp = Date.UTC(
    Number(partValues.year),
    Number(partValues.month) - 1,
    Number(partValues.day),
    Number(partValues.hour),
    Number(partValues.minute),
    Number(partValues.second),
  );

  return zonedTimestamp - date.getTime();
}

export function normalizeScheduledAtForTimezone(
  value: string | undefined,
  timeZone: string,
): string | null {
  const trimmedValue = value?.trim() ?? "";
  if (trimmedValue === "") {
    return null;
  }

  const parts = parseDateTimeLocal(trimmedValue);
  if (parts === null) {
    return null;
  }

  try {
    const utcGuess = new Date(
      Date.UTC(
        parts.year,
        parts.month - 1,
        parts.day,
        parts.hour,
        parts.minute,
      ),
    );

    const firstOffset = getTimeZoneOffsetMs(utcGuess, timeZone);
    let resolvedDate = new Date(utcGuess.getTime() - firstOffset);

    // Re-evaluate once to handle DST boundaries more accurately.
    const secondOffset = getTimeZoneOffsetMs(resolvedDate, timeZone);
    if (secondOffset !== firstOffset) {
      resolvedDate = new Date(utcGuess.getTime() - secondOffset);
    }

    if (Number.isNaN(resolvedDate.getTime())) {
      return null;
    }

    return resolvedDate.toISOString();
  } catch {
    return null;
  }
}
