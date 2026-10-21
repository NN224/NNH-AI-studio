// lib/errors.ts
/**
 * Centralized Error Codes
 *
 * These codes are used in server actions and translated on the client.
 * The actual error messages are in messages/en.json and messages/ar.json
 * under the "errors" key.
 *
 * @example
 * // Server action:
 * throw new Error(ERROR_CODES.DRAFT_NOT_FOUND);
 *
 * // Client component:
 * const t = useTranslations("errors");
 * const message = t(error.code) || t("unexpected_error");
 */

export const ERROR_CODES = {
  // Review Draft errors
  DRAFT_NOT_FOUND: "draft_not_found",
  DRAFT_ALREADY_PROCESSED: "draft_already_processed",

  // Suggested Post errors
  POST_NOT_FOUND: "post_not_found",
  POST_ALREADY_PROCESSED: "post_already_processed",

  // Resource not found errors
  REVIEW_NOT_FOUND: "review_not_found",
  LOCATION_NOT_FOUND: "location_not_found",

  // Permission errors
  PERMISSION_DENIED: "permission_denied",
  ACCOUNT_DISCONNECTED: "connection_expired",

  // Generic errors
  UPDATE_FAILED: "update_failed",
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

/**
 * Check if a string is a known error code
 */
export function isErrorCode(code: string): code is ErrorCode {
  return Object.values(ERROR_CODES).includes(code as ErrorCode);
}

export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserFacingError";
  }
}

/**
 * Configuration error thrown when required environment variables are missing
 */
export class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigurationError";
  }
}

export class ReviewNotFoundError extends Error {
  readonly code = ERROR_CODES.REVIEW_NOT_FOUND;

  constructor(id?: string, message?: string) {
    const hasId = typeof id === "string" && id !== "";
    super(message ?? `Review not found${hasId ? `: ${id}` : ""}`);
    this.name = "ReviewNotFoundError";
    Object.setPrototypeOf(this, ReviewNotFoundError.prototype);
  }
}

export class LocationNotFoundError extends Error {
  readonly code = ERROR_CODES.LOCATION_NOT_FOUND;

  constructor(id?: string, message?: string) {
    const hasId = typeof id === "string" && id !== "";
    super(message ?? `Location not found${hasId ? `: ${id}` : ""}`);
    this.name = "LocationNotFoundError";
    Object.setPrototypeOf(this, LocationNotFoundError.prototype);
  }
}
