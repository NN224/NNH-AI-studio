import enMessages from "@/messages/en.json";

/**
 * Server actions throw English messages; the user should read them in their
 * own language. Rather than threading a translator through every action, the
 * safe-action wrapper passes the final message here: known texts (the English
 * values of the "action_errors" namespace) and a few dynamic shapes are
 * replaced by the translation for the request locale. Anything unknown is
 * returned unchanged.
 */

type ErrorValues = Record<string, string | number>;

const KEY_BY_MESSAGE: ReadonlyMap<string, string> = new Map(
  Object.entries(
    (enMessages as { action_errors?: Record<string, string> }).action_errors ??
      {},
  )
    .filter(([key]) => !key.startsWith("p_"))
    .map(([key, message]) => [message, key]),
);

const PATTERNS: ReadonlyArray<{
  regex: RegExp;
  key: string;
  values: (match: RegExpMatchArray) => ErrorValues;
}> = [
  {
    regex: /^Please wait (\d+) minutes? before syncing again\.$/,
    key: "p_cooldown_minutes",
    values: (m) => ({ minutes: Number(m[1]) }),
  },
  {
    regex:
      /^You can sync again in (\d+) h (\d+) min\. The free plan syncs every 6 hours, paid plans every 10 minutes\.$/,
    key: "p_cooldown_hours",
    values: (m) => ({ hours: Number(m[1]), minutes: Number(m[2]) }),
  },
  {
    regex:
      /^You can sync again in (\d+) h\. The free plan syncs every 6 hours, paid plans every 10 minutes\.$/,
    key: "p_cooldown_hours_only",
    values: (m) => ({ hours: Number(m[1]) }),
  },
  {
    regex:
      /^You have used (\d+) of (\d+) this month\. Upgrade to Pro for unlimited\.$/,
    key: "p_quota_used",
    values: (m) => ({ used: Number(m[1]), limit: Number(m[2]) }),
  },
  {
    regex: /^Google didn't accept: ([\s\S]+)$/,
    key: "p_google_rejected",
    values: (m) => ({ detail: m[1] }),
  },
  {
    regex: /^Failed to upload avatar: ([\s\S]+)$/,
    key: "p_avatar_upload_failed",
    values: (m) => ({ detail: m[1] }),
  },
  {
    regex: /^Database error: ([\s\S]+)$/,
    key: "p_database_error",
    values: (m) => ({ detail: m[1] }),
  },
];

export function findActionErrorKey(
  message: string,
): { key: string; values?: ErrorValues } | null {
  const exact = KEY_BY_MESSAGE.get(message);
  if (exact !== undefined) return { key: exact };
  for (const pattern of PATTERNS) {
    const match = message.match(pattern.regex);
    if (match !== null) {
      return { key: pattern.key, values: pattern.values(match) };
    }
  }
  return null;
}

export async function localizeActionError(message: string): Promise<string> {
  const found = findActionErrorKey(message);
  if (found === null) return message;
  try {
    // Loaded lazily so modules that import the safe-action wrapper stay
    // importable where next-intl's ESM server build cannot run (Jest).
    const { getTranslations } = await import("next-intl/server");
    const t = await getTranslations("action_errors");
    return t(found.key, found.values);
  } catch {
    // Outside a request (tests, scripts) there is no locale; keep English.
    return message;
  }
}
