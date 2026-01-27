/**
 * Shared validation utilities
 *
 * Common validation functions used across the application
 */

// ============================================================================
// UUID Validation
// ============================================================================

/**
 * UUID v4 validation regex
 * Matches standard UUID format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
 */
export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Validates UUID format to prevent SQL injection and invalid queries
 *
 * @param id - String to validate as UUID
 * @returns true if valid UUID v4 format, false otherwise
 *
 * @example
 * ```ts
 * isValidUUID("550e8400-e29b-41d4-a716-446655440000"); // true
 * isValidUUID("invalid-id"); // false
 * isValidUUID(""); // false
 * ```
 */
export function isValidUUID(id: string): boolean {
  return typeof id === "string" && UUID_REGEX.test(id);
}
