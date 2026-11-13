// lib/inngest/utils/provider-errors.ts
// Classifies AI provider failures that no retry can fix (bad or revoked keys,
// an exhausted quota or spending cap).

const AUTH_STATUS_CODES = new Set([401, 403]);

const AUTH_MESSAGE_PATTERNS = [
  "api key",
  "denied access",
  "unauthorized",
  "invalid_api_key",
  "permission_denied",
];

const QUOTA_STATUS_CODES = new Set([429]);

const QUOTA_MESSAGE_PATTERNS = [
  "spending cap",
  "quota",
  "resource_exhausted",
  "rate limit",
];

function readStatusCode(error: object): number | undefined {
  const record = error as Record<string, unknown>;
  const status = record.statusCode ?? record.status;
  return typeof status === "number" ? status : undefined;
}

function matchesProviderError(
  error: unknown,
  statusCodes: ReadonlySet<number>,
  patterns: readonly string[],
  depth = 0,
): boolean {
  if (depth > 3 || typeof error !== "object" || error === null) {
    return false;
  }

  const status = readStatusCode(error);
  if (status !== undefined && statusCodes.has(status)) {
    return true;
  }

  const message = error instanceof Error ? error.message.toLowerCase() : "";
  if (patterns.some((pattern) => message.includes(pattern))) {
    return true;
  }

  const record = error as Record<string, unknown>;
  return (
    matchesProviderError(record.lastError, statusCodes, patterns, depth + 1) ||
    matchesProviderError(record.cause, statusCodes, patterns, depth + 1)
  );
}

/**
 * True when a provider error means the credentials or project config are
 * wrong, so retrying cannot help. Walks `cause` and the AI SDK RetryError's
 * `lastError`, because the SDK wraps the original APICallError.
 */
export function isProviderAuthError(error: unknown): boolean {
  return matchesProviderError(error, AUTH_STATUS_CODES, AUTH_MESSAGE_PATTERNS);
}

/**
 * True when the provider refuses every call for now: rate limit, exhausted
 * quota or the project's monthly spending cap. Sending the rest of a batch
 * only repeats the refusal, so the caller should stop and let a later run try.
 */
export function isProviderQuotaError(error: unknown): boolean {
  return matchesProviderError(
    error,
    QUOTA_STATUS_CODES,
    QUOTA_MESSAGE_PATTERNS,
  );
}
