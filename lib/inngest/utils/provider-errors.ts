// lib/inngest/utils/provider-errors.ts
// Classifies AI provider failures that no retry can fix (bad or revoked keys).

const AUTH_STATUS_CODES = new Set([401, 403]);

const AUTH_MESSAGE_PATTERNS = [
  "api key",
  "denied access",
  "unauthorized",
  "invalid_api_key",
  "permission_denied",
];

function readStatusCode(error: object): number | undefined {
  const record = error as Record<string, unknown>;
  const status = record.statusCode ?? record.status;
  return typeof status === "number" ? status : undefined;
}

/**
 * True when a provider error means the credentials or project config are
 * wrong, so retrying cannot help. Walks `cause` and the AI SDK RetryError's
 * `lastError`, because the SDK wraps the original APICallError.
 */
export function isProviderAuthError(error: unknown, depth = 0): boolean {
  if (depth > 3 || typeof error !== "object" || error === null) {
    return false;
  }

  const status = readStatusCode(error);
  if (status !== undefined && AUTH_STATUS_CODES.has(status)) {
    return true;
  }

  const message = error instanceof Error ? error.message.toLowerCase() : "";
  if (AUTH_MESSAGE_PATTERNS.some((pattern) => message.includes(pattern))) {
    return true;
  }

  const record = error as Record<string, unknown>;
  return (
    isProviderAuthError(record.lastError, depth + 1) ||
    isProviderAuthError(record.cause, depth + 1)
  );
}
