/**
 * Safe JSON parsing utilities
 * Prevents runtime errors from invalid JSON
 */

import { logger } from "@/lib/logger";

/**
 * Safely parse JSON with fallback value
 *
 * **WARNING**: This function does NOT perform runtime validation. The returned value
 * is cast to type `T` without checking its shape. Only use this function for parsing
 * JSON from trusted sources (e.g., your own backend, cached data you generated).
 *
 * For untrusted input (e.g., user-provided or third-party JSON), use a runtime validator
 * such as Zod or a custom type guard instead.
 *
 * @param value - The JSON string to parse
 * @param fallback - The fallback value if parsing fails
 * @returns Parsed object (cast to T) or fallback value
 *
 * @example
 * ```typescript
 * // Safe: parsing your own backend response
 * const data = safeJsonParse(cachedValue, { default: 'value' });
 *
 * // Unsafe: parsing untrusted user input without validation
 * // const data = safeJsonParse(userInput, {});  // <- could be any shape!
 * // Instead, use: const data = mySchema.parse(JSON.parse(userInput));
 * ```
 */
export function safeJsonParse<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch (error) {
    logger.warn({
      action: "safeJsonParse",
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return fallback;
  }
}

/**
 * Safely parse JSON with validation
 *
 * @param value - The JSON string to parse
 * @param validator - Function to validate the parsed value
 * @param fallback - The fallback value if parsing or validation fails
 * @returns Parsed and validated object or fallback value
 *
 * @example
 * ```typescript
 * const data = safeJsonParseWithValidation(
 *   cachedValue,
 *   (val): val is MyType => typeof val === 'object' && 'id' in val,
 *   { id: 'default' }
 * );
 * ```
 */
export function safeJsonParseWithValidation<T>(
  value: string,
  validator: (val: unknown) => val is T,
  fallback: T,
): T {
  try {
    const parsed = JSON.parse(value);
    if (validator(parsed)) {
      return parsed;
    }
    logger.warn({
      action: "safeJsonParseWithValidation",
      error: "Validation failed",
    });
    return fallback;
  } catch (error) {
    logger.warn({
      action: "safeJsonParseWithValidation",
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return fallback;
  }
}

/**
 * Safely stringify JSON
 *
 * @param value - The value to stringify
 * @param fallback - The fallback string if stringification fails
 * @returns JSON string or fallback
 *
 * @example
 * ```typescript
 * const jsonStr = safeJsonStringify(data, '{}');
 * ```
 */
export function safeJsonStringify(
  value: unknown,
  fallback: string = "{}",
): string {
  try {
    return JSON.stringify(value);
  } catch (error) {
    logger.warn({
      action: "safeJsonStringify",
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return fallback;
  }
}

/**
 * Check if a string is valid JSON
 *
 * @param value - The string to check
 * @returns true if valid JSON, false otherwise
 *
 * @example
 * ```typescript
 * if (isValidJson(str)) {
 *   const data = JSON.parse(str);
 * }
 * ```
 */
export function isValidJson(value: string): boolean {
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}
